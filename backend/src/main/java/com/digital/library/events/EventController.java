package com.digital.library.events;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.digital.library.common.ApiResponse;
import com.digital.library.common.PlatformEventPublisher;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final LearningEventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final PlatformEventPublisher eventPublisher;

    public EventController(
            LearningEventRepository eventRepository,
            EventRegistrationRepository registrationRepository,
            PlatformEventPublisher eventPublisher
    ) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.eventPublisher = eventPublisher;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse createEvent(@Valid @RequestBody CreateEventRequest request) {
        LearningEvent event = new LearningEvent();
        event.setOrganizerId(request.organizerId());
        event.setTitle(request.title());
        event.setDescription(request.description());
        event.setEventDate(request.eventDate());
        event.setCapacity(request.capacity());
        event.setTicketPrice(request.ticketPrice());
        event.setEventType(request.eventType());

        LearningEvent saved = eventRepository.save(event);
        eventPublisher.publish(
                "EVENT_CREATED",
                "EVENT",
                saved.getId().toString(),
                saved.getOrganizerId().toString(),
                "{\"title\":\"" + saved.getTitle() + "\"}"
        );

        return ApiResponse.ok("Event created", Map.of("eventId", saved.getId()));
    }

    @GetMapping
    public List<LearningEvent> listEvents() {
        return eventRepository.findAll();
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse register(@Valid @RequestBody EventRegistrationRequest request) {
        LearningEvent event = eventRepository.findById(request.eventId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        if (event.getRegisteredCount() >= event.getCapacity()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Event capacity reached");
        }

        EventRegistration registration = new EventRegistration();
        registration.setEventId(request.eventId());
        registration.setUserId(request.userId());
        registration.setStatus("CONFIRMED");
        EventRegistration saved = registrationRepository.save(registration);

        event.setRegisteredCount(event.getRegisteredCount() + 1);
        eventRepository.save(event);

        eventPublisher.publish(
                "EVENT_REGISTERED",
                "EVENT_REGISTRATION",
                saved.getId().toString(),
                request.userId().toString(),
                "{\"eventId\":\"" + request.eventId() + "\"}"
        );

        return ApiResponse.ok("Event registration complete", Map.of("registrationId", saved.getId()));
    }

    @GetMapping("/registrations/user/{userId}")
    public List<EventRegistration> userRegistrations(@PathVariable UUID userId) {
        return registrationRepository.findByUserId(userId);
    }
}

