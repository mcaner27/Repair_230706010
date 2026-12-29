package com.tsrts.repair.config;

import com.tsrts.repair.service.CurrentUser;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.utils.SpringDocUtils;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Swagger UI: the identity headers are entered once with the Authorize button. */
@Configuration
public class OpenApiConfig {

    static {
        SpringDocUtils.getConfig().addRequestWrapperToIgnore(CurrentUser.class);
    }

    @Bean
    public OpenAPI openApi() {
        return new OpenAPI()
                .info(new Info().title("Technical Service and Repair Tracking API").version("1.0"))
                .components(new Components()
                        .addSecuritySchemes("X-User-Id", header("X-User-Id"))
                        .addSecuritySchemes("X-User-Role", header("X-User-Role")))
                .addSecurityItem(new SecurityRequirement().addList("X-User-Id").addList("X-User-Role"));
    }

    private static SecurityScheme header(String name) {
        return new SecurityScheme().type(SecurityScheme.Type.APIKEY).in(SecurityScheme.In.HEADER).name(name);
    }
}
