package com.wuhan.geohub.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.wuhan.geohub.dto.PoiDTO;
import com.wuhan.geohub.dto.PoiQueryDTO;
import com.wuhan.geohub.common.PageResult;

public interface PoiService {

    PageResult<PoiDTO> queryPois(PoiQueryDTO dto);

    PoiDTO getPoiById(Long id);
}
