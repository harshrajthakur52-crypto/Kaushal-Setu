
// =====================================
// KAUSHAL SETU - WORKER REGISTRATION
// =====================================

const STORAGE_KEY = "kaushalWorkers";

function getWorkers() {
    try {
        const workers = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(workers) ? workers : [];
    } catch (error) {
        console.error("Could not read worker data:", error);
        return [];
    }
}

const workerForm = document.getElementById("workerRegistration");

if (workerForm) {
    workerForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const message = document.getElementById("workerMessage");
        const certificate = document.getElementById("workerCertificate");

        const selectedDays = Array.from(
            document.querySelectorAll('input[name="workingDays"]:checked')
        ).map(day => day.value);

        const worker = {
            id: (window.crypto && crypto.randomUUID)
                ? crypto.randomUUID()
                : "worker-" + Date.now(),

            name: document.getElementById("workerName").value.trim(),
            phone: document.getElementById("workerPhone").value.trim(),
            village: document.getElementById("workerVillage").value.trim(),
            district: document.getElementById("workerDistrict").value.trim(),
            // GPS COORDINATES
            latitude: document.getElementById("workerLatitude").value
         ? Number(document.getElementById("workerLatitude").value)
         : null,

            longitude: document.getElementById("workerLongitude").value
         ? Number(document.getElementById("workerLongitude").value)
         : null,

            education: document.getElementById("workerEducation").value,
            languages: document.getElementById("workerLanguages").value.trim(),

            category: document.getElementById("workerCategory").value,
            experience: document.getElementById("workerExperience").value,
            skills: document.getElementById("workerSkills").value.trim(),
            placesServed: document.getElementById("workerPlaces").value,
            price: Number(document.getElementById("workerPrice").value),

            startTime: document.getElementById("workerStartTime").value,
            endTime: document.getElementById("workerEndTime").value,
            workingDays: selectedDays,
            available: document.getElementById("workerAvailable").checked,
            // Only the selected filename is saved, not the actual file.
            certificateName: certificate.files.length
                ? certificate.files[0].name
                : "",

            registeredAt: new Date().toISOString()
        };

        if (!/^[0-9]{10}$/.test(worker.phone)) {
            message.textContent = "Please enter a valid 10-digit phone number.";
            message.className = "form-message error";
            return;
        }

        if (!worker.name || !worker.village || !worker.district ||
            !worker.category || !worker.experience || !worker.skills ||
            !Number.isFinite(worker.price) || worker.price < 0) {
            message.textContent = "Please complete all required fields correctly.";
            message.className = "form-message error";
            return;
        }

        try {
            const workers = getWorkers();

            // Save this new worker without deleting existing profiles.
            workers.push(worker);

            localStorage.setItem(STORAGE_KEY, JSON.stringify(workers));

            message.innerHTML =
                "Registration successful! Your worker profile has been saved in this browser. " +
                '<a href="finder.html" style="color:#F0D99D;text-decoration:underline;">Go to Find a Worker →</a>';

            message.className = "form-message success";

            workerForm.reset();
            document.getElementById("workerAvailable").checked = true;

        } catch (error) {
            console.error("Could not save worker:", error);
            message.textContent =
                "Unable to save your profile. Your browser storage may be full or unavailable.";
            message.className = "form-message error";
        }
    });
}


// =====================================
// KAUSHAL SETU - FINDER SEARCH
// =====================================

function findNearbyWorkers() {
    const results = document.getElementById("workerResults");
    const count = document.getElementById("workerCount");

    if (!results) return;

    const category = document.getElementById("searchCategory")
        .value.trim().toLowerCase();

    const location = document.getElementById("searchLocation")
        .value.trim().toLowerCase();

    const workers = getWorkers();

    const matches = workers.filter(worker => {
        const categoryMatch = !category ||
            worker.category.toLowerCase() === category;

        const workerLocation =
            `${worker.village} ${worker.district}`.toLowerCase();

        const locationMatch = !location ||
            workerLocation.includes(location);

        return categoryMatch && locationMatch;
    });

    count.textContent = `${matches.length} Worker${matches.length === 1 ? "" : "s"}`;

    if (matches.length === 0) {
        results.innerHTML = `
            <div class="empty-message">
                <h3>No Workers Found</h3>
                <p>Try another service category or location.</p>
                <p>Workers registered on this browser will appear here.</p>
            </div>
        `;
        return;
    }

    results.innerHTML = matches.map(worker => `
        <article class="worker-result-card">

            <div class="worker-card-top">
                <div>
                    <h3>${escapeHTML(worker.name)}</h3>
                    <div class="worker-category">
                        ${escapeHTML(worker.category)}
                    </div>
                </div>

                <span class="availability-status ${worker.available ? "" : "unavailable"}">
                    ${worker.available ? "Available" : "Unavailable"}
                </span>
            </div>

            <p class="worker-detail">
                <strong>Location:</strong>
                ${escapeHTML(worker.village)}, ${escapeHTML(worker.district)}
            </p>

            <p class="worker-detail">
                <strong>Experience:</strong>
                ${escapeHTML(worker.experience)}
            </p>

            <p class="worker-detail">
                <strong>Skills:</strong>
                ${escapeHTML(worker.skills)}
            </p>

            <p class="worker-detail">
                <strong>Languages:</strong>
                ${escapeHTML(worker.languages || "Not specified")}
            </p>

            <div class="worker-card-bottom">
                <div class="worker-price">
                    ₹${Number(worker.price).toLocaleString("en-IN")}
                    <small>Starting visit price</small>
                </div>

                <a class="contact-worker"
                   href="tel:+91${encodeURIComponent(worker.phone)}">
                    CONTACT WORKER
                </a>
            </div>

        </article>
    `).join("");
}


// Safely display worker-entered text.
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// Automatically show all registered workers when Finder opens.
if (document.getElementById("workerResults")) {
    findNearbyWorkers();
}


// =====================================
// WORKER GPS LOCATION
// =====================================

async function getWorkerLocation() {
    const message = document.getElementById("locationMessage");

    if (!navigator.geolocation) {
        message.textContent = "Geolocation is not supported by this browser.";
        return;
    }

    message.textContent = "Detecting your location...";

    navigator.geolocation.getCurrentPosition(
        async function (position) {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            // Save GPS coordinates
            document.getElementById("workerLatitude").value = latitude;
            document.getElementById("workerLongitude").value = longitude;

            message.textContent = "GPS captured. Finding your address...";

            try {
                const url =
                    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`;

                const response = await fetch(url);

                if (!response.ok) {
                    throw new Error("Address lookup failed");
                }

                const data = await response.json();
                const address = data.address || {};

                // Automatically fill Village / City
                const city =
                    address.village ||
                    address.town ||
                    address.city ||
                    address.hamlet ||
                    address.suburb ||
                    address.county ||
                    "";

                // Automatically fill District
                const district =
                    address.state_district ||
                    address.county ||
                    address.city_district ||
                    "";

                if (city) {
                    document.getElementById("workerVillage").value = city;
                }

                if (district) {
                    document.getElementById("workerDistrict").value = district;
                }

                if (city || district) {
                    message.textContent =
                        "✓ Location captured and address fields filled successfully!";
                } else {
                    message.textContent =
                        "GPS captured, but address details were not found. Please enter them manually.";
                }

            } catch (error) {
                console.error(error);

                message.textContent =
                    "GPS captured, but automatic address lookup failed. Please enter your village and district manually.";
            }
        },

        function (error) {
            message.textContent =
                error.code === 1
                    ? "Please allow location permission."
                    : "Unable to detect location. Please try again.";
        },

        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}


// =====================================
// CUSTOMER GPS AND NEAREST WORKERS
// =====================================

function calculateDistance(lat1, lon1, lat2, lon2) {

    const earthRadius = 6371;

    const toRadians = degree => degree * Math.PI / 180;

    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(dLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadius * c;
}


function findWorkersNearMe() {

    const message = document.getElementById("customerLocationMessage");

    message.textContent = "Detecting your current location...";

    if (!navigator.geolocation) {
        message.textContent = "Your browser does not support GPS location.";
        return;
    }

    navigator.geolocation.getCurrentPosition(

        function(position) {

            const customerLat = position.coords.latitude;
            const customerLon = position.coords.longitude;

            const workers = getWorkers();

            // Keep only workers with valid GPS coordinates.
            const nearbyWorkers = workers
                .filter(worker =>
                    worker.latitude !== null &&
                    worker.longitude !== null &&
                    Number.isFinite(Number(worker.latitude)) &&
                    Number.isFinite(Number(worker.longitude)) &&
                    worker.available === true
                )
                .map(worker => ({
                    ...worker,
                    distance: calculateDistance(
                        customerLat,
                        customerLon,
                        Number(worker.latitude),
                        Number(worker.longitude)
                    )
                }))
                .sort((a, b) => a.distance - b.distance);

            message.textContent =
                `Location detected! Found ${nearbyWorkers.length} available workers with GPS locations.`;

            displayNearestWorkers(nearbyWorkers);
        },

        function(error) {

            if (error.code === 1) {
                message.textContent = "Please allow location permission.";
            } else if (error.code === 2) {
                message.textContent = "Your location is unavailable.";
            } else {
                message.textContent = "Location request timed out. Try again.";
            }

        },

        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }

    );
}


// Display workers in nearest-first order.

function displayNearestWorkers(workers) {

    const results = document.getElementById("workerResults");
    const count = document.getElementById("workerCount");

    count.textContent = `${workers.length} Nearby Workers`;

    if (workers.length === 0) {

        results.innerHTML = `
            <div class="empty-message">
                <h3>No Nearby Workers Found</h3>
                <p>Try registering workers with GPS locations.</p>
            </div>
        `;

        return;
    }

    results.innerHTML = workers.map(worker => `

        <article class="worker-result-card">

            <div class="worker-card-top">

                <div>
                    <h3>${escapeHTML(worker.name)}</h3>

                    <div class="worker-category">
                        ${escapeHTML(worker.category)}
                    </div>
                </div>

                <span class="availability-status">
                    Available
                </span>

            </div>

            <p class="worker-detail">
                <strong>Location:</strong>
                ${escapeHTML(worker.village)}, ${escapeHTML(worker.district)}
            </p>

            <p class="worker-detail">
                <strong>Experience:</strong>
                ${escapeHTML(worker.experience)}
            </p>

            <p class="worker-detail">
                <strong>Distance:</strong>
                ${worker.distance < 1
                    ? `${Math.round(worker.distance * 1000)} metres`
                    : `${worker.distance.toFixed(2)} km`}
            </p>

            <div class="worker-card-bottom">

                <div class="worker-price">
                    ₹${Number(worker.price).toLocaleString("en-IN")}
                    <small>Starting visit price</small>
                </div>

                <a class="contact-worker"
                   href="tel:+91${encodeURIComponent(worker.phone)}">
                    CONTACT WORKER
                </a>

            </div>

            <a class="book-worker-button"
               href="booking.html?workerId=${encodeURIComponent(worker.id)}">
                BOOK NOW
            </a>

        </article>

    `).join("");

}

// =====================================
// KAUSHAL SETU - WORKER DASHBOARD
// =====================================

// Convert phone numbers into a comparable 10-digit format
function normalizeDashboardPhone(phone) {
    return String(phone || "").replace(/\D/g, "").slice(-10);
}


// Load worker profile using registered phone number
function loadWorkerDashboard() {

    const phoneInput = document.getElementById("dashboardPhone");
    const message = document.getElementById("dashboardLoginMessage");

    const enteredPhone = normalizeDashboardPhone(phoneInput.value);

    if (enteredPhone.length !== 10) {
        message.textContent = "Please enter a valid 10-digit phone number.";
        return;
    }

    const workers = getWorkers();

    const worker = workers.find(item =>
        normalizeDashboardPhone(item.phone) === enteredPhone
    );

    if (!worker) {
        message.textContent = "No worker profile found. Please check your registered phone number.";
        return;
    }

    // Display profile section
    document.getElementById("profileLogin").hidden = true;
    document.getElementById("workerDashboard").hidden = false;

    // Fill personal information
    document.getElementById("dashboardWorkerId").value = worker.id;
    document.getElementById("dashboardWorkerName").textContent = worker.name || "Worker";
    document.getElementById("dashboardWorkerCategory").textContent = worker.category || "Professional";

    document.getElementById("dashboardName").value = worker.name || "";
    document.getElementById("dashboardPhoneEdit").value = worker.phone || "";
    document.getElementById("dashboardVillage").value = worker.village || "";
    document.getElementById("dashboardDistrict").value = worker.district || "";
    document.getElementById("dashboardExperience").value = worker.experience || "";
    document.getElementById("dashboardPrice").value = worker.price ?? "";

    // Fill professional details
    document.getElementById("dashboardSkills").value = worker.skills || "";
    document.getElementById("dashboardPlaces").value = worker.placesServed || "";

    // Fill working schedule
    document.getElementById("dashboardStartTime").value = worker.startTime || "";
    document.getElementById("dashboardEndTime").value = worker.endTime || "";

    // Restore selected working days
    const selectedDays = worker.workingDays || [];

    document.querySelectorAll('input[name="dashboardDays"]').forEach(box => {
        box.checked = selectedDays.includes(box.value);
    });

    // Restore availability
    document.getElementById("dashboardAvailable").checked =
        worker.available === true;

    updateDashboardStatus();

    // LOAD WORKER BOOKING REQUESTS
    displayWorkerBookings(worker.id);
    displayWorkerNotifications(worker.id);

    message.textContent = "";
}


// Update availability label
function updateDashboardStatus() {

    const available = document.getElementById("dashboardAvailable").checked;
    const status = document.getElementById("dashboardStatus");

    status.textContent = available ? "Available" : "Unavailable";

    status.style.background = available ? "#193b28" : "#492323";
    status.style.color = available ? "#7de0a1" : "#ff9999";
}


// Save edited worker profile
const dashboardForm = document.getElementById("dashboardForm");

if (dashboardForm) {

    dashboardForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const workers = getWorkers();

        const workerId = document.getElementById("dashboardWorkerId").value;

        const workerIndex = workers.findIndex(item =>
            String(item.id) === String(workerId)
        );

        if (workerIndex === -1) {
            document.getElementById("dashboardSaveMessage").textContent =
                "Worker profile not found. Please log in again.";
            return;
        }

        const updatedPhone =
            document.getElementById("dashboardPhoneEdit").value.trim();

        if (normalizeDashboardPhone(updatedPhone).length !== 10) {
            document.getElementById("dashboardSaveMessage").textContent =
                "Please enter a valid 10-digit phone number.";
            return;
        }

        // Collect selected working days
        const workingDays = Array.from(
            document.querySelectorAll('input[name="dashboardDays"]:checked')
        ).map(box => box.value);

        // Update existing worker data
        workers[workerIndex] = {
            ...workers[workerIndex],

            name: document.getElementById("dashboardName").value.trim(),
            phone: updatedPhone,
            village: document.getElementById("dashboardVillage").value.trim(),
            district: document.getElementById("dashboardDistrict").value.trim(),
            experience: document.getElementById("dashboardExperience").value.trim(),
            price: Number(document.getElementById("dashboardPrice").value),

            skills: document.getElementById("dashboardSkills").value.trim(),
            placesServed: document.getElementById("dashboardPlaces").value.trim(),

            startTime: document.getElementById("dashboardStartTime").value,
            endTime: document.getElementById("dashboardEndTime").value,

            workingDays: workingDays,

            available: document.getElementById("dashboardAvailable").checked,

            updatedAt: new Date().toISOString()
        };

        // Save updated information
        localStorage.setItem(STORAGE_KEY, JSON.stringify(workers));

        // Update dashboard heading
        document.getElementById("dashboardWorkerName").textContent =
            workers[workerIndex].name;

        document.getElementById("dashboardSaveMessage").textContent =
            "✓ Your profile has been updated successfully!";

        updateDashboardStatus();
    });
}


// Update status immediately when checkbox changes
const dashboardAvailability = document.getElementById("dashboardAvailable");

if (dashboardAvailability) {
    dashboardAvailability.addEventListener("change", updateDashboardStatus);
}


// Log out of dashboard
function dashboardLogout() {

    document.getElementById("workerDashboard").hidden = true;
    document.getElementById("profileLogin").hidden = false;

    document.getElementById("dashboardPhone").value = "";
    document.getElementById("dashboardLoginMessage").textContent = "";
    document.getElementById("dashboardSaveMessage").textContent = "";
}


// =====================================
// KAUSHAL SETU - CUSTOMER BOOKING SYSTEM
// =====================================

const bookingForm = document.getElementById("bookingForm");

if (bookingForm) {

    const params = new URLSearchParams(window.location.search);
    const selectedWorkerId = params.get("workerId");

    const workers = getWorkers();

    const selectedWorker = workers.find(worker =>
        String(worker.id) === String(selectedWorkerId)
    );

    const bookingInfo = document.getElementById("bookingWorkerInfo");
    const submitButton = bookingForm.querySelector('button[type="submit"]');

    // Set minimum booking date to today
    const dateInput = document.getElementById("serviceDate");
    const today = new Date();
    const localToday = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    dateInput.min = localToday;

    // Check whether a worker was selected
    if (!selectedWorker) {

        bookingInfo.textContent =
            "No worker selected. Please return to Find Workers and select a professional.";

        submitButton.disabled = true;

        document.getElementById("bookingMessage").textContent =
            "Please select a worker before booking.";

    } else {

        document.getElementById("bookingWorkerId").value =
            selectedWorker.id;

        bookingInfo.textContent =
            "Professional: " + selectedWorker.name +
            " | Category: " + selectedWorker.category +
            " | Location: " + selectedWorker.village +
            ", " + selectedWorker.district;
    }


    // Submit booking request
    bookingForm.addEventListener("submit", function(event) {

        event.preventDefault();

        if (!selectedWorker) return;

        const customerPhone =
            document.getElementById("customerPhone").value.trim();

        if (!/^\d{10}$/.test(customerPhone)) {
            document.getElementById("bookingMessage").textContent =
                "Please enter a valid 10-digit phone number.";
            return;
        }

        const serviceDate = dateInput.value;

        if (!serviceDate || serviceDate < localToday) {
            document.getElementById("bookingMessage").textContent =
                "Please select today or a future date.";
            return;
        }

        // Create booking object
        const booking = {
            id: (crypto.randomUUID)
                ? crypto.randomUUID()
                : "BOOK-" + Date.now(),

            workerId: selectedWorker.id,
            workerName: selectedWorker.name,
            workerPhone: selectedWorker.phone,
            workerCategory: selectedWorker.category,

            customerName:
                document.getElementById("customerName").value.trim(),

            customerPhone: customerPhone,

            serviceDate: serviceDate,

            serviceTime:
                document.getElementById("serviceTime").value,

            customerAddress:
                document.getElementById("customerAddress").value.trim(),

            workDescription:
                document.getElementById("workDescription").value.trim(),

            status: "Pending",

            createdAt: new Date().toISOString()
        };

        // Save booking in LocalStorage
        const bookings = JSON.parse(
            localStorage.getItem("kaushalBookings") || "[]"
        );

        bookings.push(booking);

        localStorage.setItem(
            "kaushalBookings",
            JSON.stringify(bookings)
        );

        document.getElementById("bookingMessage").textContent =
            "✓ Booking request sent successfully! Your request is Pending.";

        bookingForm.reset();

        dateInput.min = localToday;
    });
}

// =====================================
// WORKER BOOKING REQUEST MANAGEMENT
// =====================================

function displayWorkerBookings(workerId) {

    const container = document.getElementById("workerBookingRequests");

    if (!container) return;

    const bookings = JSON.parse(
        localStorage.getItem("kaushalBookings") || "[]"
    );

    // Show only requests for the logged-in worker
    const workerBookings = bookings.filter(booking =>
        String(booking.workerId) === String(workerId)
    );

    if (workerBookings.length === 0) {
        container.innerHTML = `
            <div class="empty-message">
                <h3>No Booking Requests Yet</h3>
                <p>New customer requests will appear here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = workerBookings.map(booking => `

        <article class="booking-request-card">

            <div class="booking-request-heading">
                <h3>${escapeHTML(booking.customerName)}</h3>
                <span class="booking-status ${escapeHTML(booking.status.toLowerCase())}">
                    ${escapeHTML(booking.status)}
                </span>
            </div>

            <p><strong>Customer Phone:</strong>
                ${escapeHTML(booking.customerPhone)}
            </p>

            <p><strong>Service Date:</strong>
                ${escapeHTML(booking.serviceDate)}
            </p>

            <p><strong>Preferred Time:</strong>
                ${escapeHTML(booking.serviceTime)}
            </p>

            <p><strong>Address:</strong>
                ${escapeHTML(booking.customerAddress)}
            </p>

            <p><strong>Work Description:</strong>
                ${escapeHTML(booking.workDescription)}
            </p>

            <div class="booking-request-actions">

                ${
                    booking.status === "Pending"
                    ? `
                        <button type="button"
                            class="accept-booking"
                            data-action="accept"
                            data-booking-id="${escapeHTML(booking.id)}">
                            ACCEPT
                        </button>

                        <button type="button"
                            class="reject-booking"
                            data-action="reject"
                            data-booking-id="${escapeHTML(booking.id)}">
                            REJECT
                        </button>
                    `
                    : `
                        <p class="booking-final-status">
                            Request ${escapeHTML(booking.status)}
                        </p>
                    `
                }

            </div>

        </article>

    `).join("");
}


// Accept or reject a booking
const bookingRequestContainer =
    document.getElementById("workerBookingRequests");

if (bookingRequestContainer) {

    bookingRequestContainer.addEventListener("click", function(event) {

        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const bookingId = button.dataset.bookingId;
        const action = button.dataset.action;

        const bookings = JSON.parse(
            localStorage.getItem("kaushalBookings") || "[]"
        );

        const booking = bookings.find(item =>
            String(item.id) === String(bookingId)
        );

        if (!booking || booking.status !== "Pending") return;

        const workerId =
            document.getElementById("dashboardWorkerId").value;

        if (String(booking.workerId) !== String(workerId)) return;

        booking.status = action === "accept" ? "Accepted" : "Rejected";

        localStorage.setItem(
            "kaushalBookings",
            JSON.stringify(bookings)
        );

        displayWorkerBookings(workerId);
    });
}

// ==================================
// CUSTOMER DASHBOARD
// ==================================

function loadCustomerBookings() {
    const phoneInput = document.getElementById("customerDashboardPhone");
    const message = document.getElementById("customerLoginMessage");

    const phone = String(phoneInput.value || "")
        .replace(/\D/g, "")
        .slice(-10);

    if (phone.length !== 10) {
        message.textContent = "Please enter a valid 10-digit phone number.";
        return;
    }

    const bookings = JSON.parse(
        localStorage.getItem("kaushalBookings") || "[]"
    );

    const customerBookings = bookings.filter(booking =>
        String(booking.customerPhone || "")
            .replace(/\D/g, "")
            .slice(-10) === phone
    );

    if (customerBookings.length === 0) {
        message.textContent = "No bookings found for this phone number.";
        return;
    }

    document.getElementById("customerLogin").hidden = true;
    document.getElementById("customerBookingDashboard").hidden = false;

    displayCustomerBookings(customerBookings);
    displayCustomerNotifications(phone);
}


function displayCustomerBookings(bookings) {
    const container = document.getElementById("customerBookingResults");

    if (!container) return;

    container.innerHTML = bookings.slice().reverse().map(booking => `
        <article class="booking-request-card">

            <div class="booking-request-heading">
                <h3>${escapeHTML(booking.workerName || "Worker")}</h3>

                <span class="booking-status ${escapeHTML(
                    (booking.status || "Pending").toLowerCase()
                )}">
                    ${escapeHTML(booking.status || "Pending")}
                </span>
            </div>

            <p><strong>Service:</strong> ${escapeHTML(booking.workerCategory || "")}</p>
            <p><strong>Booking Date:</strong> ${escapeHTML(booking.serviceDate || "")}</p>
            <p><strong>Preferred Time:</strong> ${escapeHTML(booking.serviceTime || "")}</p>
            <p><strong>Address:</strong> ${escapeHTML(booking.customerAddress || "")}</p>
            <p><strong>Work Description:</strong> ${escapeHTML(booking.workDescription || "")}</p>
            <p><strong>Worker Phone:</strong> ${escapeHTML(booking.workerPhone || "")}</p>

            ${
                booking.status === "Pending"
                ? `<button
                    class="reject-booking"
                    type="button"
                    data-cancel-booking="${escapeHTML(booking.id)}">
                    CANCEL REQUEST
                   </button>`
                : ""
            }

        </article>
    `).join("");
}


// Cancel a pending booking
const customerBookingContainer = document.getElementById("customerBookingResults");

if (customerBookingContainer) {
    customerBookingContainer.addEventListener("click", function(event) {

        const button = event.target.closest("[data-cancel-booking]");

        if (!button) return;

        const bookingId = button.dataset.cancelBooking;

        const phone = String(
            document.getElementById("customerDashboardPhone").value || ""
        ).replace(/\D/g, "").slice(-10);

        const bookings = JSON.parse(
            localStorage.getItem("kaushalBookings") || "[]"
        );

        const booking = bookings.find(item =>
            String(item.id) === String(bookingId)
        );

        if (!booking || booking.status !== "Pending") return;

        const bookingPhone = String(booking.customerPhone || "")
            .replace(/\D/g, "")
            .slice(-10);

        if (bookingPhone !== phone) return;

        booking.status = "Cancelled";

        localStorage.setItem("kaushalBookings", JSON.stringify(bookings));

        const updatedBookings = bookings.filter(item =>
            String(item.customerPhone || "")
                .replace(/\D/g, "")
                .slice(-10) === phone
        );

        displayCustomerBookings(updatedBookings);
        displayCustomerNotifications(phone);
    });
}


// Customer Dashboard Logout
function customerDashboardLogout() {
    document.getElementById("customerBookingDashboard").hidden = true;
    document.getElementById("customerLogin").hidden = false;

    document.getElementById("customerDashboardPhone").value = "";
    document.getElementById("customerLoginMessage").textContent = "";
}


// ==================================
// WORKER NOTIFICATION SYSTEM
// ==================================

function displayWorkerNotifications(workerId) {

    const container = document.getElementById("workerNotifications");

    if (!container) return;

    const bookings = JSON.parse(
        localStorage.getItem("kaushalBookings") || "[]"
    );

    const notifications = bookings.filter(booking =>
        String(booking.workerId) === String(workerId) &&
        booking.status === "Pending"
    );
    console.log("Worker ID:", workerId);
    console.log("All bookings:", bookings);
    console.log("Matching notifications:", notifications);

    if (notifications.length === 0) {
        container.innerHTML = `
            <p class="dashboard-message">
                No new booking notifications.
            </p>
        `;
        return;
    }

    container.innerHTML = notifications.slice().reverse().map(booking => `
        <div class="notification-card">

            <div class="notification-icon">🔔</div>

            <div class="notification-content">
                <h4>New Booking Request</h4>

                <p>
                    <strong>${escapeHTML(booking.customerName)}</strong>
                    requested your ${escapeHTML(booking.workerCategory)} service.
                </p>

                <p>
                    Date: ${escapeHTML(booking.serviceDate)}
                    | Time: ${escapeHTML(booking.serviceTime)}
                </p>

                <span class="notification-status">Pending Action</span>
            </div>

        </div>
    `).join("");
}

// ==================================
// CUSTOMER NOTIFICATION SYSTEM
// ==================================

function displayCustomerNotifications(phone) {

    const container = document.getElementById("customerNotifications");

    if (!container) return;

    const bookings = JSON.parse(
        localStorage.getItem("kaushalBookings") || "[]"
    );

    const customerBookings = bookings.filter(booking =>
        String(booking.customerPhone || "")
            .replace(/\D/g, "")
            .slice(-10) === phone
    );

    const updatedBookings = customerBookings.filter(booking =>
        ["Accepted", "Rejected", "Cancelled"].includes(booking.status)
    );

    if (updatedBookings.length === 0) {
        container.innerHTML = `
            <p class="dashboard-message">
                No new booking updates.
            </p>
        `;
        return;
    }

    container.innerHTML = updatedBookings.slice().reverse().map(booking => {

        let message = "";

        if (booking.status === "Accepted") {
            message = "Your booking has been accepted by the worker.";
        } else if (booking.status === "Rejected") {
            message = "Sorry, the worker has rejected your booking.";
        } else if (booking.status === "Cancelled") {
            message = "This booking request has been cancelled.";
        }

        return `
            <div class="notification-card">

                <div class="notification-icon">🔔</div>

                <div class="notification-content">

                    <h4>Booking Update</h4>

                    <p>${escapeHTML(message)}</p>

                    <p>
                        <strong>Worker:</strong>
                        ${escapeHTML(booking.workerName || "Professional")}
                    </p>

                    <p>
                        <strong>Service Date:</strong>
                        ${escapeHTML(booking.serviceDate || "")}
                    </p>

                    <span class="notification-status">
                        ${escapeHTML(booking.status)}
                    </span>

                </div>

            </div>
        `;
    }).join("");
}


// ==========================================
// AUTOMATIC DASHBOARD UPDATES
// ==========================================

window.addEventListener("storage", function(event) {

    // Run only when booking data changes
    if (event.key !== "kaushalBookings") return;

    const bookings = JSON.parse(event.newValue || "[]");

    // Update Worker Dashboard
    const workerIdInput = document.getElementById("dashboardWorkerId");

    if (workerIdInput && workerIdInput.value) {

        const workerId = workerIdInput.value;

        displayWorkerBookings(workerId);
        displayWorkerNotifications(workerId);
    }

    // Update Customer Dashboard
    const customerPhoneInput = document.getElementById("customerDashboardPhone");

    if (customerPhoneInput && customerPhoneInput.value) {

        const phone = String(customerPhoneInput.value)
            .replace(/\D/g, "")
            .slice(-10);

        const customerBookings = bookings.filter(booking =>
            String(booking.customerPhone || "")
                .replace(/\D/g, "")
                .slice(-10) === phone
        );

        displayCustomerBookings(customerBookings);
        displayCustomerNotifications(phone);
    }

});


// ==================================
// RESET ALL KAUSHAL SETU DATA
// ==================================

function resetAllSiteData() {

    const confirmReset = confirm(
        "WARNING!\n\nThis will permanently delete:\n\n" +
        "• All registered workers\n" +
        "• All customer booking records\n\n" +
        "Are you sure you want to continue?"
    );

    if (!confirmReset) {
        return;
    }

    const finalConfirmation = confirm(
        "Final confirmation: Delete ALL KAUSHAL SETU data?"
    );

    if (!finalConfirmation) {
        return;
    }

    localStorage.removeItem("kaushalWorkers");
    localStorage.removeItem("kaushalBookings");

    alert("All KAUSHAL SETU worker and booking data has been deleted successfully!");

    window.location.reload();
}
