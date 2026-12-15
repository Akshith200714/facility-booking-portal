
const API_URL = "http://127.0.0.1:5000";

// =====================================
// FACILITY SELECTION
// =====================================

function bookFacility(facilityName) {
    selectFacility(facilityName);
}

function selectFacility(facilityName) {
    window.location.href =
        "booking.html?facility=" + encodeURIComponent(facilityName);
}


// =====================================
// USER REGISTRATION
// =====================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = document.getElementById("fullName").value.trim();
        const email = document.getElementById("registerEmail").value.trim();
        const password = document.getElementById("registerPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {
            alert("Passwords do not match!");
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    name: name,
                    email: email,
                    password: password
                })
            });

            const result = await response.json();

            if (response.ok) {
                alert("Registration successful! Please login.");
                registerForm.reset();
                window.location.href = "login.html";
            } else {
                alert(result.error || "Registration failed!");
            }

        } catch (error) {
            console.error("Registration error:", error);
            alert("Cannot connect to server.");
        }
    });
}


// =====================================
// USER LOGIN
// =====================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document.getElementById("loginEmail").value.trim();
        const password = document.getElementById("loginPassword").value;

        try {
            const response = await fetch(`${API_URL}/api/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    email: email,
                    password: password
                })
            });

            const result = await response.json();

            if (response.ok) {
                alert("Welcome " + result.user.name + "! Login successful.");
                window.location.href = "index.html";
            } else {
                alert(result.error || "Invalid login details.");
            }

        } catch (error) {
            console.error("Login error:", error);
            alert("Server connection failed.");
        }
    });
}


// =====================================
// DISPLAY SELECTED FACILITY
// =====================================

const facilityInput = document.getElementById("facility");

if (facilityInput) {
    const params = new URLSearchParams(window.location.search);

    facilityInput.value = params.get("facility") || "";
}


// =====================================
// SET MINIMUM BOOKING DATE
// =====================================

const dateInput = document.getElementById("bookingDate");

if (dateInput) {
    const today = new Date();

    const localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    dateInput.min = localDate;
}


// =====================================
// CONTACT FORM
// =====================================

const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", function(event) {
        event.preventDefault();

        alert("Thank you! Your message has been received.");
        contactForm.reset();
    });
}


// =====================================
// REAL DATABASE BOOKING
// =====================================

const bookingForm = document.getElementById("bookingForm");

if (bookingForm) {
    bookingForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const facilityName = document.getElementById("facility").value.trim();
        const bookingDate = document.getElementById("bookingDate").value;
        const timeSlot = document.getElementById("timeSlot").value;
        const purpose = document.getElementById("purpose").value.trim();

        if (!facilityName || !bookingDate || !timeSlot || !purpose) {
            alert("Please fill all booking details.");
            return;
        }

        try {
            // FETCH FACILITIES FROM MYSQL THROUGH FLASK

            const facilitiesResponse = await fetch(
                `${API_URL}/api/facilities`
            );

            if (!facilitiesResponse.ok) {
                throw new Error("Could not load facilities.");
            }

            const facilities = await facilitiesResponse.json();

            // NORMALIZE FACILITY NAMES

            const normalizeName = function(name) {
                return String(name || "")
                    .trim()
                    .replace(/\s+/g, " ")
                    .toLowerCase();
            };

            console.log("Selected facility:", facilityName);
            console.log("Available facilities:", facilities);

            // FIND MATCHING FACILITY

            const selectedFacility = facilities.find(function(item) {
                return normalizeName(item.name) === normalizeName(facilityName);
            });

            if (!selectedFacility) {
                alert(
                    "Facility not found: " + facilityName +
                    "\nAvailable facilities: " +
                    facilities.map(item => item.name).join(", ")
                );
                return;
            }

            // SPLIT TIME SLOT

            const [startTime, endTime] = timeSlot.split("-");

            // SEND BOOKING TO BACKEND

            const response = await fetch(`${API_URL}/api/bookings`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    facility_id: selectedFacility.id,
                    booking_date: bookingDate,
                    start_time: startTime + ":00",
                    end_time: endTime + ":00",
                    purpose: purpose
                })
            });

            const result = await response.json();

            if (response.ok) {
                alert(
                    "Booking successful! Your booking ID is " +
                    result.booking_id
                );

                bookingForm.reset();

            } else {
                alert(result.error || "Booking failed.");
            }

        } catch (error) {
            console.error("Booking error:", error);
            alert("Unable to connect to booking server.");
        }
    });
}


// =====================================
// LOGIN PASSWORD VISIBILITY
// =====================================

const togglePassword = document.getElementById("togglePassword");

if (togglePassword) {
    togglePassword.addEventListener("click", function() {
        const password = document.getElementById("loginPassword");

        if (password.type === "password") {
            password.type = "text";
            togglePassword.textContent = "Hide";
        } else {
            password.type = "password";
            togglePassword.textContent = "Show";
        }
    });
}

// =====================================
// MY BOOKINGS - LOAD FROM DATABASE
// =====================================


const bookingList = document.getElementById("bookingList");
const emptyMessage = document.getElementById("emptyMessage");

async function loadMyBookings() {

    if (!bookingList) return;

    try {
        const response = await fetch(`${API_URL}/api/my-bookings`, {
            method: "GET",
            credentials: "include"
        });

        const bookings = await response.json();

        bookingList.innerHTML = "";

        if (!response.ok) {
            alert(bookings.error || "Unable to load bookings");
            return;
        }

        if (!bookings || bookings.length === 0) {
            if (emptyMessage) {
                emptyMessage.style.display = "block";
            }
            return;
        }

        if (emptyMessage) {
            emptyMessage.style.display = "none";
        }

        bookings.forEach(function(booking) {

            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${booking.facility_name}</td>
                <td>${booking.booking_date}</td>
                <td>${booking.start_time} - ${booking.end_time}</td>
                <td>${booking.purpose}</td>
                <td>${booking.status}</td>
            `;

            const actionCell = document.createElement("td");

            if ((booking.status || "").trim().toLowerCase() === "booked") {

                const cancelButton = document.createElement("button");

                cancelButton.textContent = "Cancel";
                cancelButton.className = "btn";
                cancelButton.style.backgroundColor = "#dc3545";
                cancelButton.style.color = "white";
                cancelButton.style.border = "none";
                cancelButton.style.padding = "8px 15px";
                cancelButton.style.cursor = "pointer";

                cancelButton.addEventListener("click", function() {
                    cancelBooking(booking.id);
                });

                actionCell.appendChild(cancelButton);

            } else {
                actionCell.textContent = "Not Available";
            }

            row.appendChild(actionCell);
            bookingList.appendChild(row);

        });

    } catch (error) {
        console.error("My Bookings Error:", error);
        alert("Unable to connect to server");
    }
}


// CANCEL BOOKING

async function cancelBooking(bookingId) {

    const confirmCancel = confirm(
        "Are you sure you want to cancel this booking?"
    );

    if (!confirmCancel) return;

    try {

        const response = await fetch(
            `${API_URL}/api/bookings/${bookingId}/cancel`,
            {
                method: "PUT",
                credentials: "include"
            }
        );

        const result = await response.json();

        if (response.ok) {
            alert("Booking cancelled successfully!");
            loadMyBookings();
        } else {
            alert(result.error || "Unable to cancel booking");
        }

    } catch (error) {
        console.error("Cancel Error:", error);
        alert("Server connection failed");
    }
}


if (bookingList) {
    loadMyBookings();
}
// =====================================
// ADMIN DASHBOARD - REAL DATABASE DATA
// =====================================

const totalUsersElement = document.getElementById("totalUsers");
const loggedUsersElement = document.getElementById("loggedUsers");
const totalBookingsElement = document.getElementById("totalBookings");
const totalFacilitiesElement = document.getElementById("totalFacilities");

if (
    totalUsersElement ||
    loggedUsersElement ||
    totalBookingsElement ||
    totalFacilitiesElement
) {

    async function loadAdminDashboard() {

        try {
            // FETCH USER AND BOOKING STATISTICS

            const statsResponse = await fetch(`${API_URL}/api/stats`);

            if (!statsResponse.ok) {
                throw new Error("Unable to load dashboard statistics");
            }

            const stats = await statsResponse.json();

            if (totalUsersElement) {
                totalUsersElement.textContent = stats.total_users;
            }

            if (totalBookingsElement) {
                totalBookingsElement.textContent = stats.total_bookings;
            }

            // Active logged-in sessions are not tracked by the current backend.
            if (loggedUsersElement) {
                document.getElementById("loggedUsers").textContent =stats.logged_users;
            }

            // FETCH TOTAL FACILITIES

            const facilitiesResponse = await fetch(
                `${API_URL}/api/facilities`
            );

            if (!facilitiesResponse.ok) {
                throw new Error("Unable to load facilities");
            }

            const facilities = await facilitiesResponse.json();

            if (totalFacilitiesElement) {
                totalFacilitiesElement.textContent = facilities.length;
            }

        } catch (error) {
            console.error("Admin Dashboard Error:", error);
            alert("Unable to load admin dashboard data.");
        }
    }

    loadAdminDashboard();
}
// CHECK LOGIN STATUS
async function checkLoginStatus() {
    const logoutBtn = document.getElementById("logoutBtn");

    if (!logoutBtn) return;

    try {
        const response = await fetch(`${API_URL}/api/me`, {
            credentials: "include"
        });

        logoutBtn.style.display = response.ok ? "inline-block" : "none";

    } catch (error) {
        logoutBtn.style.display = "none";
    }
}


// LOGOUT FUNCTION
async function logoutUser() {
    try {
        const response = await fetch(`${API_URL}/api/logout`, {
            method: "POST",
            credentials: "include"
        });

        if (response.ok) {
            alert("Logged out successfully!");
            window.location.href = "index.html";
        } else {
            alert("Logout failed. Please try again.");
        }

    } catch (error) {
        alert("Unable to connect to server.");
    }
}

checkLoginStatus();