package com.digital.library.analytics;

import java.util.List;
import java.util.Map;

import com.digital.library.events.EventRegistrationRepository;
import com.digital.library.library.BorrowRecordRepository;
import com.digital.library.marketplace.MarketplaceOrder;
import com.digital.library.marketplace.MarketplaceOrderRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final EventMetricRepository eventMetricRepository;
    private final BorrowRecordRepository borrowRecordRepository;
    private final MarketplaceOrderRepository marketplaceOrderRepository;
    private final EventRegistrationRepository eventRegistrationRepository;

    public AnalyticsController(
            EventMetricRepository eventMetricRepository,
            BorrowRecordRepository borrowRecordRepository,
            MarketplaceOrderRepository marketplaceOrderRepository,
            EventRegistrationRepository eventRegistrationRepository
    ) {
        this.eventMetricRepository = eventMetricRepository;
        this.borrowRecordRepository = borrowRecordRepository;
        this.marketplaceOrderRepository = marketplaceOrderRepository;
        this.eventRegistrationRepository = eventRegistrationRepository;
    }

    @GetMapping("/events")
    public List<EventMetric> eventMetrics() {
        return eventMetricRepository.findAll();
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        double totalRevenue = marketplaceOrderRepository.findAll()
                .stream()
                .map(MarketplaceOrder::getAmount)
                .mapToDouble(amount -> amount.doubleValue())
                .sum();

        return Map.of(
                "libraryUsage", borrowRecordRepository.count(),
                "marketplaceRevenue", totalRevenue,
                "eventParticipation", eventRegistrationRepository.count(),
                "trackedEventTypes", eventMetricRepository.count()
        );
    }
}

