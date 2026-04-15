package com.digital.library.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class KafkaTopicConfig {

    @Bean
    public NewTopic platformEventsTopic() {
        return new NewTopic("platform-events", 3, (short) 1);
    }
}

