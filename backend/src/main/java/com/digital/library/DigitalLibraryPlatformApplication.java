package com.digital.library;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

@SpringBootApplication
@EnableCaching
public class DigitalLibraryPlatformApplication {

    public static void main(String[] args) {
        SpringApplication.run(DigitalLibraryPlatformApplication.class, args);
    }
}

