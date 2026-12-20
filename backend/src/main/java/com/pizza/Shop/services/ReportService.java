package com.pizza.Shop.services;

import com.pizza.Shop.service.exception.InvalidRequestException;
import com.pizza.Shop.services.dto.BestSellerRow;
import com.pizza.Shop.services.dto.SalesPerDayPoint;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.bson.Document;
import org.bson.types.Decimal128;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationExpression;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {

    private static final ZoneId MANILA = ZoneId.of("Asia/Manila");
    private static final Pattern ISO_DATE = Pattern.compile("\\d{4}-\\d{2}-\\d{2}");
    private static final BigDecimal ZERO_MONEY = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

    private final MongoTemplate mongoTemplate;

    public ReportService(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Transactional(readOnly = true)
    public List<SalesPerDayPoint> salesPerDay(String ownerId, String fromValue, String toValue) {
        DateRange range = parseDateRange(fromValue, toValue);
        Criteria criteria = salesInRange(ownerId, range);

        AggregationExpression dateToString = context -> new Document(
                "$dateToString",
                new Document("format", "%Y-%m-%d")
                        .append("date", "$createdAt")
                        .append("timezone", MANILA.getId()));

        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(criteria),
                Aggregation.project("totalAmount").and(dateToString).as("date"),
                Aggregation.group("date")
                        .sum("totalAmount").as("totalSales")
                        .count().as("orders"),
                Aggregation.sort(org.springframework.data.domain.Sort.Direction.ASC, "_id"));

        List<Document> results = mongoTemplate.aggregate(aggregation, "sales", Document.class)
                .getMappedResults();
        Map<LocalDate, SalesPerDayPoint> pointsByDate = new HashMap<>();
        for (Document result : results) {
            LocalDate date = LocalDate.parse(requiredString(result.get("_id"), "_id"));
            pointsByDate.put(date, new SalesPerDayPoint(
                    date,
                    toMoney(result.get("totalSales")),
                    toLong(result.get("orders"), "orders")));
        }

        long dayCount = ChronoUnit.DAYS.between(range.from(), range.to()) + 1;
        List<SalesPerDayPoint> points = new ArrayList<>((int) dayCount);
        for (long offset = 0; offset < dayCount; offset++) {
            LocalDate date = range.from().plusDays(offset);
            points.add(pointsByDate.getOrDefault(
                    date, new SalesPerDayPoint(date, ZERO_MONEY, 0)));
        }
        return points;
    }

    @Transactional(readOnly = true)
    public List<BestSellerRow> bestSellers(
            String ownerId, String fromValue, String toValue, String limitValue) {
        DateRange range = parseDateRange(fromValue, toValue);
        int limit = parseLimit(limitValue);

        AggregationExpression lineRevenue = context -> new Document(
                "$multiply", List.of("$items.quantity", "$items.unitPrice"));
        Aggregation aggregation = Aggregation.newAggregation(
                Aggregation.match(salesInRange(ownerId, range)),
                Aggregation.unwind("items"),
                Aggregation.group("items.name")
                        .sum("items.quantity").as("qtySold")
                        .sum(lineRevenue).as("revenue"),
                Aggregation.sort(org.springframework.data.domain.Sort.Direction.DESC, "qtySold"),
                Aggregation.limit(limit));

        List<Document> results = mongoTemplate.aggregate(aggregation, "sales", Document.class)
                .getMappedResults();
        List<BestSellerRow> rows = new ArrayList<>(results.size());
        for (Document result : results) {
            rows.add(new BestSellerRow(
                    requiredString(result.get("_id"), "_id"),
                    toLong(result.get("qtySold"), "qtySold"),
                    toMoney(result.get("revenue"))));
        }
        return rows;
    }

    private Criteria salesInRange(String ownerId, DateRange range) {
        return Criteria.where("ownerId").is(ownerId)
                .and("createdAt")
                .gte(range.startInclusive())
                .lt(range.endExclusive());
    }

    private DateRange parseDateRange(String fromValue, String toValue) {
        LocalDate from = parseDate(fromValue, "from");
        LocalDate to = parseDate(toValue, "to");
        if (from.isAfter(to)) {
            throw new InvalidRequestException("'from' must not be after 'to'");
        }
        long dayCount = ChronoUnit.DAYS.between(from, to) + 1;
        if (dayCount > 366) {
            throw new InvalidRequestException("Date range must not exceed 366 days");
        }
        try {
            return new DateRange(
                    from,
                    to,
                    from.atStartOfDay(MANILA).toInstant(),
                    to.plusDays(1).atStartOfDay(MANILA).toInstant());
        } catch (DateTimeException exception) {
            throw new InvalidRequestException("Date range is outside the supported range");
        }
    }

    private LocalDate parseDate(String value, String parameter) {
        if (value == null || !ISO_DATE.matcher(value).matches()) {
            throw new InvalidRequestException(
                    "'" + parameter + "' is required in YYYY-MM-DD format");
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeException exception) {
            throw new InvalidRequestException(
                    "'" + parameter + "' must be a valid calendar date");
        }
    }

    private int parseLimit(String value) {
        if (value == null) {
            return 5;
        }
        final int limit;
        try {
            limit = Integer.parseInt(value);
        } catch (NumberFormatException exception) {
            throw new InvalidRequestException("'limit' must be an integer between 1 and 20");
        }
        if (limit < 1 || limit > 20) {
            throw new InvalidRequestException("'limit' must be between 1 and 20");
        }
        return limit;
    }

    private BigDecimal toMoney(Object value) {
        BigDecimal amount;
        if (value instanceof Decimal128 decimal128) {
            amount = decimal128.bigDecimalValue();
        } else if (value instanceof BigDecimal bigDecimal) {
            amount = bigDecimal;
        } else if (value instanceof Number number) {
            amount = new BigDecimal(number.toString());
        } else {
            throw new IllegalStateException("Expected numeric MongoDB money value");
        }
        return amount.setScale(2, RoundingMode.HALF_UP);
    }

    private long toLong(Object value, String field) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        throw new IllegalStateException("Expected numeric MongoDB value for " + field);
    }

    private String requiredString(Object value, String field) {
        if (value instanceof String string) {
            return string;
        }
        throw new IllegalStateException("Expected string MongoDB value for " + field);
    }

    private record DateRange(
            LocalDate from,
            LocalDate to,
            Instant startInclusive,
            Instant endExclusive) {
    }
}
