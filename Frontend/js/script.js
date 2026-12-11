
function bookFacility(facilityName) {

    alert(
        "You selected " + facilityName +
        ". Booking page will open soon!"
    );

}

// Registration Form Validation

const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const password =
            document.getElementById("registerPassword").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;

        if (password !== confirmPassword) {
            alert("Passwords do not match!");
            return;
        }

        alert("Registration form validated successfully!");
    });
}

// Login Form Validation

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", function(event) {
        event.preventDefault();

        alert("Login form submitted! Backend connection is pending.");
    });
}

function selectFacility(facilityName) {
    alert(
        facilityName +
        " selected! Slot booking functionality is coming next."
    );
}

function selectFacility(facilityName) {

    window.location.href =
        "booking.html?facility=" +
        encodeURIComponent(facilityName);

}

// Display selected facility

const facilityInput = document.getElementById("facility");

if (facilityInput) {
    const params = new URLSearchParams(window.location.search);

    facilityInput.value = params.get("facility") || "";
}

// Set minimum booking date to today

const dateInput = document.getElementById("bookingDate");

if (dateInput) {
    const today = new Date();
    const localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    dateInput.min = localDate;
}

// CONTACT FORM DEMO

const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", function(event) {
        event.preventDefault();

        alert("Thank you! Your message has been received.");

        contactForm.reset();
    });
}

// Booking Form Validation
const bookingForm = document.getElementById("bookingForm");

if (bookingForm) {
    bookingForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const facility = document.getElementById("facility").value;
        const date = document.getElementById("bookingDate").value;
        const time = document.getElementById("timeSlot").value;
        const purpose = document.getElementById("purpose").value;

        if (!facility || !date || !time || !purpose.trim()) {
            alert("Please fill all booking details.");
            return;
        }

        const selectedDate = new Date(date + "T00:00:00");
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (selectedDate < today) {
            alert("Please select today or a future date.");
            return;
        }

        alert("Booking details validated successfully!");
    });
}

// Login Password Visibility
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
