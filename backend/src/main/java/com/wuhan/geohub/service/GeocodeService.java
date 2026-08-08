package com.wuhan.geohub.service;

import java.util.Map;

public interface GeocodeService {

    Map<String, Object> search(String keyword);

    Map<String, Object> reverse(Double lon, Double lat);
}
