package com.wuhan.geohub;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.transaction.annotation.EnableTransactionManagement;

@SpringBootApplication
@EnableTransactionManagement
public class GeohubApplication {

    public static void main(String[] args) {
        SpringApplication.run(GeohubApplication.class, args);
    }
}
