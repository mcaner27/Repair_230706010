package com.tsrts.repair.web;

import com.tsrts.repair.service.ApiException;
import com.tsrts.repair.service.CurrentUser;
import com.tsrts.repair.service.UserRole;
import com.tsrts.repair.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Arrays;

/** Checks the identity headers and the role of every /api request. Endpoints are closed unless annotated. */
@Component
public class RoleInterceptor implements HandlerInterceptor {

    static final String USER_ATTRIBUTE = RoleInterceptor.class.getName() + ".user";

    private final UserService users;

    public RoleInterceptor(UserService users) {
        this.users = users;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!(handler instanceof HandlerMethod method) || method.hasMethodAnnotation(PublicEndpoint.class)) {
            return true;
        }
        CurrentUser user = readUser(request);
        AllowedRoles allowed = method.getMethodAnnotation(AllowedRoles.class);
        if (allowed == null || !Arrays.asList(allowed.value()).contains(user.role())) {
            throw ApiException.forbidden("Bu işlem için yetkiniz yok.");
        }
        request.setAttribute(USER_ATTRIBUTE, user);
        return true;
    }

    private CurrentUser readUser(HttpServletRequest request) {
        CurrentUser user;
        try {
            user = new CurrentUser(Integer.parseInt(request.getHeader("X-User-Id")),
                    UserRole.valueOf(request.getHeader("X-User-Role")));
        } catch (IllegalArgumentException | NullPointerException e) {
            throw ApiException.unauthenticated();
        }
        if (!users.exists(user)) {
            throw ApiException.unauthenticated();
        }
        return user;
    }
}
