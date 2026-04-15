package com.digital.library.config;

import java.math.BigDecimal;

import com.digital.library.membership.MembershipPlan;
import com.digital.library.membership.MembershipPlanRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataSeeder {

    @Bean
    CommandLineRunner seedMemberships(MembershipPlanRepository membershipPlanRepository) {
        return args -> {
            if (membershipPlanRepository.count() > 0) {
                return;
            }

            MembershipPlan free = new MembershipPlan();
            free.setName("FREE");
            free.setPrice(BigDecimal.ZERO);
            free.setDurationDays(3650);
            free.setFeatures("Browse catalog, join forum");

            MembershipPlan pro = new MembershipPlan();
            pro.setName("PRO");
            pro.setPrice(BigDecimal.valueOf(29));
            pro.setDurationDays(30);
            pro.setFeatures("Unlimited digital borrowing, marketplace discounts, premium events");

            MembershipPlan institution = new MembershipPlan();
            institution.setName("INSTITUTION");
            institution.setPrice(BigDecimal.valueOf(499));
            institution.setDurationDays(30);
            institution.setFeatures("Admin controls, multi-user seats, institutional analytics");

            membershipPlanRepository.save(free);
            membershipPlanRepository.save(pro);
            membershipPlanRepository.save(institution);
        };
    }
}

