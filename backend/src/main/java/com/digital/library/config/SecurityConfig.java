package com.digital.library.config;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.Map;

import com.digital.library.auth.AuthTokenAuthenticationFilter;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            AuthTokenAuthenticationFilter authTokenAuthenticationFilter,
            ObjectMapper objectMapper
    ) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(logout -> logout
                        .logoutUrl("/logout")
                        .invalidateHttpSession(true)
                        .deleteCookies("JSESSIONID")
                        .logoutSuccessHandler((request, response, authentication) -> {
                                response.setStatus(HttpServletResponse.SC_OK);
                                response.setContentType("application/json");
                                response.getWriter().write("{\"message\":\"Logged out successfully\"}");
                        }))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/api/auth/register",
                                "/api/auth/login",
                                "/api/media/files/**",
                                "/swagger-ui.html",
                                "/swagger-ui/**",
                                "/api-docs/**",
                                "/actuator/health"
                        ).permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/memberships").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/library/books").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/marketplace/listings").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/marketplace/listings/*/reviews").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/events").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/forum/threads").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/forum/threads/*/replies").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/memberships").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/library/books").hasAnyRole("ADMIN", "INSTITUTION")
                        .requestMatchers(HttpMethod.POST, "/api/marketplace/listings")
                        .hasAnyRole("SELLER", "EDUCATOR", "COURSE_CREATOR", "TUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/events")
                        .hasAnyRole("EDUCATOR", "COURSE_CREATOR", "TUTOR", "INSTITUTION", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/media")
                        .hasAnyRole("SELLER", "EDUCATOR", "COURSE_CREATOR", "TUTOR", "INSTITUTION", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/media/upload")
                        .hasAnyRole("SELLER", "EDUCATOR", "COURSE_CREATOR", "TUTOR", "INSTITUTION", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/forum/threads/*/lock").hasAnyRole("ADMIN", "MODERATOR")
                        .requestMatchers(HttpMethod.POST, "/api/admin/forums/*/lock").hasAnyRole("ADMIN", "MODERATOR")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/book-sharing/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/analytics/**").hasRole("ADMIN")
                        .requestMatchers("/api/auth/users/**").authenticated()
                        .requestMatchers("/api/library/borrow/**").authenticated()
                        .requestMatchers("/api/library/return/**").authenticated()
                        .requestMatchers("/api/marketplace/orders/**").authenticated()
                        .requestMatchers("/api/events/register").authenticated()
                        .requestMatchers("/api/events/registrations/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/forum/threads").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/forum/threads/*/replies").authenticated()
                        .requestMatchers("/api/media/**").authenticated()
                        .requestMatchers("/api/notifications/**").authenticated()
                        .anyRequest().authenticated()
                )
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) ->
                                writeErrorResponse(response, objectMapper, HttpServletResponse.SC_UNAUTHORIZED, "Authentication is required"))
                        .accessDeniedHandler((request, response, accessDeniedException) ->
                                writeErrorResponse(response, objectMapper, HttpServletResponse.SC_FORBIDDEN, "You do not have permission to access this resource"))
                )
                .addFilterBefore(authTokenAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .cors(Customizer.withDefaults());

        return http.build();
    }

    private void writeErrorResponse(
            HttpServletResponse response,
            ObjectMapper objectMapper,
            int statusCode,
            String message
    ) throws IOException {
        response.setStatus(statusCode);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write(objectMapper.writeValueAsString(Map.of(
                "status", "ERROR",
                "message", message,
                "timestamp", OffsetDateTime.now()
        )));
    }
}
