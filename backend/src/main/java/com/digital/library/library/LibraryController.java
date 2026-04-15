package com.digital.library.library;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.digital.library.common.ApiResponse;
import com.digital.library.common.PlatformEventPublisher;
import jakarta.validation.Valid;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/library")
public class LibraryController {

    private final BookRepository bookRepository;
    private final BorrowRecordRepository borrowRecordRepository;
    private final PlatformEventPublisher eventPublisher;

    public LibraryController(
            BookRepository bookRepository,
            BorrowRecordRepository borrowRecordRepository,
            PlatformEventPublisher eventPublisher
    ) {
        this.bookRepository = bookRepository;
        this.borrowRecordRepository = borrowRecordRepository;
        this.eventPublisher = eventPublisher;
    }

    @PostMapping("/books")
    @ResponseStatus(HttpStatus.CREATED)
    @CacheEvict(value = "books", allEntries = true)
    public ApiResponse createBook(@Valid @RequestBody BookRequest request) {
        Book book = new Book();
        book.setTitle(request.title());
        book.setAuthor(request.author());
        book.setCategory(request.category());
        book.setDescription(request.description());
        book.setInventoryCount(request.inventoryCount());
        book.setCoverImageUrl(request.coverImageUrl());
        book.setDigitalAvailable(request.digitalAvailable());

        Book saved = bookRepository.save(book);
        eventPublisher.publish(
                "BOOK_CREATED",
                "BOOK",
                saved.getId().toString(),
                "system",
                "{\"title\":\"" + saved.getTitle() + "\"}"
        );

        return ApiResponse.ok("Book created", Map.of("bookId", saved.getId()));
    }

    @GetMapping("/books")
    @Cacheable("books")
    public List<Book> listBooks(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category
    ) {
        if (q != null && !q.isBlank()) {
            return bookRepository.findByTitleContainingIgnoreCase(q);
        }
        if (category != null && !category.isBlank()) {
            return bookRepository.findByCategoryIgnoreCase(category);
        }
        return bookRepository.findAll();
    }

    @PostMapping("/borrow")
    @ResponseStatus(HttpStatus.CREATED)
    @CacheEvict(value = "books", allEntries = true)
    public ApiResponse borrow(@Valid @RequestBody BorrowRequest request) {
        Book book = bookRepository.findById(request.bookId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found"));

        if (!request.reservationOnly()) {
            if (book.getInventoryCount() <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No inventory available");
            }
            book.setInventoryCount(book.getInventoryCount() - 1);
            bookRepository.save(book);
        }

        BorrowRecord record = new BorrowRecord();
        record.setBookId(book.getId());
        record.setUserId(request.userId());
        record.setBorrowedAt(OffsetDateTime.now());
        record.setDueAt(OffsetDateTime.now().plusDays(14));
        record.setStatus(request.reservationOnly() ? "RESERVED" : "BORROWED");
        BorrowRecord saved = borrowRecordRepository.save(record);

        eventPublisher.publish(
                "BOOK_BORROWED",
                "BORROW",
                saved.getId().toString(),
                request.userId().toString(),
                "{\"bookId\":\"" + saved.getBookId() + "\",\"status\":\"" + saved.getStatus() + "\"}"
        );

        return ApiResponse.ok("Borrow/reservation created", Map.of("recordId", saved.getId(), "status", saved.getStatus()));
    }

    @PostMapping("/return/{recordId}")
    @CacheEvict(value = "books", allEntries = true)
    public ApiResponse returnBook(@PathVariable UUID recordId) {
        BorrowRecord record = borrowRecordRepository.findById(recordId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Borrow record not found"));

        if ("RETURNED".equalsIgnoreCase(record.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Book already returned");
        }

        Book book = bookRepository.findById(record.getBookId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Book not found"));

        record.setStatus("RETURNED");
        record.setReturnedAt(OffsetDateTime.now());
        borrowRecordRepository.save(record);

        book.setInventoryCount(book.getInventoryCount() + 1);
        bookRepository.save(book);

        eventPublisher.publish(
                "BOOK_RETURNED",
                "BORROW",
                record.getId().toString(),
                record.getUserId().toString(),
                "{\"bookId\":\"" + record.getBookId() + "\"}"
        );

        return ApiResponse.ok("Book returned", Map.of("recordId", record.getId()));
    }

    @GetMapping("/borrow/user/{userId}")
    public List<BorrowRecord> userBorrowHistory(@PathVariable UUID userId) {
        return borrowRecordRepository.findByUserId(userId);
    }
}

