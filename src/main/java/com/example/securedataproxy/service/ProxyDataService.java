package com.example.securedataproxy.service;

import com.example.securedataproxy.dto.ProxyDataResponse;
import com.example.securedataproxy.model.Permission;
import com.example.securedataproxy.model.ProxyData;
import com.example.securedataproxy.repository.ProxyDataRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;

import java.util.Set;

@Service
public class ProxyDataService {

    private static final Logger logger = LoggerFactory.getLogger(ProxyDataService.class);

    private final ProxyDataRepository proxyDataRepository;

    public ProxyDataService(ProxyDataRepository proxyDataRepository) {
        this.proxyDataRepository = proxyDataRepository;
    }

    @PreAuthorize("hasAuthority('PERM_PROXY_READ')")
    public ProxyDataResponse fetchSecureData(String clientRef, String requestedBy, Set<String> authorities) {
        logger.info("Authorized proxy lookup for clientRef '{}' requested by '{}'", clientRef, requestedBy);
        ProxyData data = proxyDataRepository.findByClientRef(clientRef)
                .orElseThrow(() -> new EntityNotFoundException("Proxy data not found for clientRef: " + clientRef));

        boolean canReadConfidential = authorities.contains("PERM_" + Permission.CONFIDENTIAL_READ.name());
        if (!canReadConfidential && !"INTERNAL".equalsIgnoreCase(data.getClassification())) {
            throw new AccessDeniedException("You do not have permission to access " + data.getClassification() + " proxy data");
        }

        return new ProxyDataResponse(
                data.getClientRef(),
                data.getClassification(),
                data.getPayload(),
                data.getLastUpdated(),
                requestedBy
        );
    }
}
