package com.digital.library.auth;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, UUID> {
    Optional<AppUser> findByEmailIgnoreCase(String email);
    java.util.List<AppUser> findByFullNameContainingIgnoreCaseOrEmailContainingIgnoreCase(String name, String email);
}

