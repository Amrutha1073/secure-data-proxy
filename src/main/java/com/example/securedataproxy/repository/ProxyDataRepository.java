package com.example.securedataproxy.repository;

import com.example.securedataproxy.model.ProxyData;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ProxyDataRepository extends JpaRepository<ProxyData, Long> {
    Optional<ProxyData> findByClientRef(String clientRef);
}
