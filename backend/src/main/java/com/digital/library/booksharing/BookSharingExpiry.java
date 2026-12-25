package com.digital.library.booksharing;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@EnableScheduling
class BookSharingExpiry {
    private static final Logger LOG = LoggerFactory.getLogger(BookSharingExpiry.class);
    private final BookSharingService sharing;

    BookSharingExpiry(BookSharingService sharing) {
        this.sharing = sharing;
    }

    @Scheduled(fixedDelay = 30_000, initialDelay = 30_000)
    void expireDueExchanges() {
        for (var id : sharing.dueIds()) {
            try {
                sharing.expire(id);
            } catch (RuntimeException e) {
                LOG.error("Could not expire book exchange {}", id, e);
            }
        }
    }
}
