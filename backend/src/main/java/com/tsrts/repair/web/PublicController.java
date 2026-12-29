package com.tsrts.repair.web;

import com.tsrts.repair.service.RequestService;
import com.tsrts.repair.service.UserRole;
import com.tsrts.repair.service.UserService;
import com.tsrts.repair.web.dto.Requests;
import com.tsrts.repair.web.dto.Responses.Tracking;
import com.tsrts.repair.web.dto.Responses.User;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Login user list and public tracking. */
@RestController
@RequestMapping("/api")
public class PublicController {

    private final UserService users;
    private final RequestService requests;

    public PublicController(UserService users, RequestService requests) {
        this.users = users;
        this.requests = requests;
    }

    @PublicEndpoint
    @GetMapping("/users")
    public List<User> users(@RequestParam UserRole role) {
        return users.list(role);
    }

    @PublicEndpoint
    @PostMapping("/track")
    public Tracking track(@Valid @RequestBody Requests.Track body) {
        return requests.track(body.requestNo(), body.contact());
    }
}
