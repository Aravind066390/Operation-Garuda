import { useEffect, useState } from "react";

import {
    Activity,
    MapPin,
    Search,
    ShieldCheck,
    Upload,
    CheckCircle2,
    ArrowRight,
    Info,
    Sparkles,
    Clock,
    AlertCircle,
    FileText
} from "lucide-react";

import {
    MapContainer,
    TileLayer,
    Marker,
    useMap,
    useMapEvents
} from "react-leaflet";

import L from "leaflet";

const API = "http://127.0.0.1:8001";

const DEFAULT_CENTER = [12.9141, 74.8560];

const markerIcon = new L.Icon({
    iconUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});


// ==================================================
// MAP COMPONENTS
// ==================================================

function MapEvents({ onSelect }) {
    useMapEvents({
        click(event) {
            onSelect({
                lat: event.latlng.lat,
                lng: event.latlng.lng
            });
        }
    });

    return null;
}

function MapRecenter({ position }) {
    const map = useMap();

    useEffect(() => {
        map.invalidateSize();

        if (position) {
            map.flyTo([position.lat, position.lng], 16);
        }
    }, [map, position]);

    return null;
}


// ==================================================
// LOCATION UTILITIES
// ==================================================

async function searchAddress(query) {
    const url = new URL(
        "https://nominatim.openstreetmap.org/search"
    );

    url.search = new URLSearchParams({
        q: query,
        format: "json",
        limit: "1",
        countrycodes: "in"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Address search failed.");
    }

    const results = await response.json();

    if (!results.length) {
        throw new Error("Location not found.");
    }

    return {
        lat: Number(results[0].lat),
        lng: Number(results[0].lon),
        address: results[0].display_name
    };
}

async function reverseAddress(lat, lng) {
    const url = new URL(
        "https://nominatim.openstreetmap.org/reverse"
    );

    url.search = new URLSearchParams({
        lat,
        lon: lng,
        format: "json",
        addressdetails: "1"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Could not identify this location.");
    }

    const data = await response.json();
    const address = data.address || {};

    return (
        address.road ||
        address.neighbourhood ||
        address.suburb ||
        address.village ||
        address.town ||
        address.city ||
        data.display_name ||
        ""
    );
}


// ==================================================
// TRACKING UTILITIES
// ==================================================

function formatDate(value) {
    if (!value) {
        return "Not available";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleString();
}

function TrackingDetail({ label, value }) {
    return (
        <div className="tracking-detail">
            <span>{label}</span>

            <strong>
                {value === null || value === undefined || value === ""
                    ? "Not available"
                    : String(value)}
            </strong>
        </div>
    );
}


// ==================================================
// COMPLAINT TRACKING COMPONENT
// ==================================================

function TrackComplaint({ initialReference = "" }) {

    const [referenceId, setReferenceId] = useState(initialReference);
    const [complaint, setComplaint] = useState(null);
    const [trackingLoading, setTrackingLoading] = useState(false);
    const [trackingError, setTrackingError] = useState("");

    async function trackComplaint(event) {
        event.preventDefault();

        const reference = referenceId.trim();

        if (!reference) {
            setTrackingError(
                "Enter your complaint Reference ID."
            );

            setComplaint(null);
            return;
        }

        setTrackingLoading(true);
        setTrackingError("");
        setComplaint(null);

        try {

            const response = await fetch(
                `${API}/api/complaints/track/${encodeURIComponent(reference)}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail ||
                    "Unable to retrieve this complaint."
                );
            }

            setComplaint(data);

        } catch (error) {

            setTrackingError(
                error.message ||
                "Could not connect to the tracking service."
            );

        } finally {

            setTrackingLoading(false);

        }
    }

    const coordinates = complaint?.location;

    const hasCoordinates =
        coordinates?.latitude !== null &&
        coordinates?.latitude !== undefined &&
        coordinates?.longitude !== null &&
        coordinates?.longitude !== undefined;

    return (

        <section className="tracking-section" id="track">

            <div className="tracking-heading">

                <span className="eyebrow">
                    COMPLAINT SERVICES
                </span>

                <h2>Track your complaint</h2>

                <p>
                    Enter the Reference ID provided after submitting
                    your complaint to retrieve its current record.
                </p>

            </div>


            {/* REFERENCE ID SEARCH */}

            <form
                className="tracking-search"
                onSubmit={trackComplaint}
            >

                <div className="tracking-input-wrap">

                    <Search size={19} />

                    <input
                        value={referenceId}
                        onChange={event =>
                            setReferenceId(event.target.value)
                        }
                        placeholder="Enter your complaint Reference ID"
                        aria-label="Complaint Reference ID"
                    />

                </div>

                <button
                    type="submit"
                    disabled={trackingLoading}
                >

                    {trackingLoading
                        ? "Searching..."
                        : "Track complaint"}

                    <ArrowRight size={17} />

                </button>

            </form>


            {/* ERROR */}

            {trackingError && (

                <div
                    className="tracking-error"
                    role="alert"
                >

                    <AlertCircle size={19} />

                    {trackingError}

                </div>

            )}


            {/* TRACKING RESULT */}

            {complaint && (

                <div className="tracking-result">

                    <div className="tracking-result-header">

                        <div>

                            <span className="eyebrow">
                                COMPLAINT RECORD
                            </span>

                            <h3>Complaint details</h3>

                        </div>

                        <span className="tracking-status">

                            <CheckCircle2 size={15} />

                            {complaint.status || "Status unavailable"}

                        </span>

                    </div>


                    {/* REFERENCE */}

                    <div className="tracking-reference">

                        <span>REFERENCE ID</span>

                        <strong>
                            {complaint.reference_id}
                        </strong>

                    </div>


                    {/* DESCRIPTION */}

                    <div className="tracking-description">

                        <h4>
                            <FileText size={17} />
                            Description
                        </h4>

                        <p>
                            {complaint.description}
                        </p>

                    </div>


                    {/* BASIC DETAILS */}

                    <div className="tracking-details-grid">

                        <TrackingDetail
                            label="Category"
                            value={complaint.category}
                        />

                        <TrackingDetail
                            label="Area"
                            value={complaint.area}
                        />

                        <TrackingDetail
                            label="People affected"
                            value={complaint.people_affected}
                        />

                        <TrackingDetail
                            label="Priority"
                            value={
                                complaint.priority?.label
                                    ? `${complaint.priority.label} (${complaint.priority.score ?? "N/A"})`
                                    : "Not available"
                            }
                        />

                        <TrackingDetail
                            label="Submitted"
                            value={formatDate(complaint.created_at)}
                        />

                        <TrackingDetail
                            label="Received by receiver"
                            value={formatDate(complaint.received_at)}
                        />

                    </div>


                    {/* PRIORITY REASON */}

                    {complaint.priority?.reason && (

                        <div className="tracking-information">

                            <strong>
                                Priority assessment
                            </strong>

                            <p>
                                {complaint.priority.reason}
                            </p>

                        </div>

                    )}


                    {/* LOCATION */}

                    <div className="tracking-location">

                        <h4>
                            <MapPin size={17} />
                            Reported location
                        </h4>

                        {hasCoordinates ? (

                            <>

                                <p>
                                    Latitude: {coordinates.latitude}
                                    {" Â· "}
                                    Longitude: {coordinates.longitude}
                                </p>

                                <a
                                    href={`https://www.openstreetmap.org/?mlat=${coordinates.latitude}&mlon=${coordinates.longitude}#map=17/${coordinates.latitude}/${coordinates.longitude}`}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    View reported location on map
                                </a>

                            </>

                        ) : (

                            <p>
                                Map coordinates were not provided.
                            </p>

                        )}

                        {complaint.device_location?.address && (

                            <p>
                                Device location:{" "}
                                {complaint.device_location.address}
                            </p>

                        )}

                    </div>


                    {/* DEVICE GPS INFORMATION */}

                    <div className="tracking-details-grid">

                        <TrackingDetail
                            label="Device GPS latitude"
                            value={complaint.device_location?.latitude}
                        />

                        <TrackingDetail
                            label="Device GPS longitude"
                            value={complaint.device_location?.longitude}
                        />

                        <TrackingDetail
                            label="GPS accuracy"
                            value={
                                complaint.device_location?.accuracy_meters != null
                                    ? `${complaint.device_location.accuracy_meters} metres`
                                    : null
                            }
                        />

                        <TrackingDetail
                            label="GPS captured"
                            value={formatDate(
                                complaint.device_location?.captured_at
                            )}
                        />

                    </div>


                    {/* DUPLICATE INFORMATION */}

                    <div className="tracking-information">

                        <strong>
                            Duplicate information
                        </strong>

                        <p>

                            {complaint.duplicate?.duplicate_of
                                ? `Linked to complaint #${complaint.duplicate.duplicate_of}.`
                                : "No linked duplicate complaint recorded."}

                            {complaint.duplicate?.similarity != null &&
                                ` Similarity: ${(Number(complaint.duplicate.similarity) * 100).toFixed(1)}%.`}

                        </p>

                    </div>


                    {/* IMAGE */}

                    <div className="tracking-information">

                        <strong>
                            Supporting photograph
                        </strong>

                        <p>
                            {complaint.image_name ||
                                "No photograph recorded for this complaint."}
                        </p>

                    </div>


                    {/* FOOTNOTE */}

                    <div className="tracking-footnote">

                        <Clock size={16} />

                        This information is retrieved from the receiver's
                        complaint database.

                        <ShieldCheck size={16} />

                    </div>

                </div>

            )}


            {!complaint && !trackingError && (

                <div className="tracking-hint">

                    <ShieldCheck size={20} />

                    Your Reference ID is the unique ID generated
                    when your complaint is submitted.

                </div>

            )}

        </section>

    );
}


// ==================================================
// MAIN APPLICATION
// ==================================================

export default function App() {

    const [description, setDescription] = useState("");
    const [area, setArea] = useState("");
    const [people, setPeople] = useState(5);

    const [search, setSearch] = useState("");
    const [location, setLocation] = useState(null);

    const [photo, setPhoto] = useState(null);

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [result, setResult] = useState(null);

    const [activePage, setActivePage] = useState("report");
    const [deviceLocation, setDeviceLocation] = useState(null);
    const [gpsLoading, setGpsLoading] = useState(false);
    const [gpsMessage, setGpsMessage] = useState("");


    // ==================================================
    // DEVICE GPS
    // ==================================================

    function captureDeviceLocation() {
        setGpsMessage("");

        if (!navigator.geolocation) {
            setGpsMessage("Geolocation is not supported by this browser.");
            return;
        }

        setGpsLoading(true);

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const point = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };

                setDeviceLocation({
                    ...point,
                    accuracy: position.coords.accuracy,
                    capturedAt: new Date(position.timestamp).toISOString()
                });

                // Use the detected position as the complaint map location.
                setLocation(point);

                try {
                    const address = await reverseAddress(point.lat, point.lng);
                    if (address) setArea(address);
                } catch {
                    // Coordinates remain usable if reverse geocoding fails.
                }

                setGpsMessage("Current location detected successfully.");
                setGpsLoading(false);
            },
            (error) => {
                if (error.code === 1) {
                    setGpsMessage("Location permission denied. Allow location access in your browser and try again.");
                } else if (error.code === 2) {
                    setGpsMessage("Your current location is unavailable. Try again or select a point on the map.");
                } else {
                    setGpsMessage("Location request timed out. Please try again.");
                }

                setGpsLoading(false);
            },
            {
                enableHighAccuracy: true,
                timeout: 20000,
                maximumAge: 0
            }
        );
    }


    // ==================================================
    // LOCATION SELECTION
    // ==================================================

    async function selectLocation(point) {

        setLocation(point);
        setMessage("");

        try {

            const address = await reverseAddress(
                point.lat,
                point.lng
            );

            if (address) {
                setArea(address);
            }

        } catch (error) {

            setMessage(error.message);

        }
    }


    // ==================================================
    // ADDRESS SEARCH
    // ==================================================

    async function findLocation() {

        if (!search.trim()) {

            setMessage("Enter an address first.");

            return;
        }

        setLoading(true);
        setMessage("");

        try {

            const found = await searchAddress(search);

            setLocation({
                lat: found.lat,
                lng: found.lng
            });

            setArea(
                found.address.split(",").slice(0, 3).join(",")
            );

        } catch (error) {

            setMessage(error.message);

        }

        setLoading(false);
    }


    // ==================================================
    // SUBMIT COMPLAINT
    // ==================================================

    async function submitComplaint(event) {

        event.preventDefault();

        setMessage("");
        setResult(null);

        if (description.trim().length < 12) {

            setMessage(
                "Description must contain at least 12 characters."
            );

            return;
        }

        if (!area.trim() || !location) {

            setMessage(
                "Please select a location on the map."
            );

            return;
        }

        const form = new FormData();

        form.append("description", description.trim());
        form.append("area", area.trim());
        form.append("latitude", location.lat);
        form.append("longitude", location.lng);
        form.append("people_affected", people);

        if (deviceLocation) {
            form.append("device_latitude", deviceLocation.lat);
            form.append("device_longitude", deviceLocation.lng);
            form.append("location_accuracy", deviceLocation.accuracy);
            form.append("device_location_captured_at", deviceLocation.capturedAt);
        }

        if (photo) {
            form.append("image", photo);
        }

        setLoading(true);

        try {

            const response = await fetch(
                `${API}/api/complaints`,
                {
                    method: "POST",
                    body: form
                }
            );

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.detail || "Submission failed."
                );

            }

            setResult(data);

            // Reset form after successful submission

            setDescription("");
            setArea("");
            setPeople(5);
            setLocation(null);
            setSearch("");
            setPhoto(null);
            setDeviceLocation(null);
            setGpsMessage("");

        } catch (error) {

            setMessage(
                error.message +
                " Check whether the CivicLens API is running."
            );

        }

        setLoading(false);
    }


    // ==================================================
    // RENDER
    // ==================================================

    return (

        <div className="website">


            {/* =========================================
                NAVIGATION
            ========================================= */}

            <header className="navbar">

                <a className="brand" href="#home" onClick={() => setActivePage("report")}>

                    <span className="brand-icon">
                        <Activity />
                    </span>

                    <span>
                        Civic<span className="blue">Lens</span>
                        <small>SMART CITY PLATFORM</small>
                    </span>

                </a>

                <nav>

                    <a href="#report" onClick={() => setActivePage("report")}>
                        Report an issue
                    </a>

                    <a href="#track" onClick={() => setActivePage("track")}>
                        Track complaint
                    </a>

                    <a href="#process" onClick={() => setActivePage("report")}>
                        How it works
                    </a>

                </nav>

                <div className="secure">

                    <ShieldCheck size={17} />

                    Citizen Services

                </div>

            </header>


            {/* =========================================
                HERO
            ========================================= */}

            {activePage === "report" && (<>
            <section className="hero" id="home">

                <div>

                    <div className="eyebrow">

                        <span className="dot"></span>

                        YOUR CITY. YOUR VOICE.

                    </div>

                    <h1>

                        Better cities<br />

                        <span>begin with you.</span>

                    </h1>

                    <p>
                        Report civic issues, identify their exact
                        location and help authorities understand
                        what needs attention.
                    </p>

                    <a href="#report" className="hero-button" onClick={() => setActivePage("report")}>

                        Report an issue

                        <ArrowRight size={17} />

                    </a>

                </div>


                <div className="hero-art">

                    <div className="art-circle">

                        <div className="art-city">

                            <div className="sun"></div>

                            <div className="building one"></div>

                            <div className="building two"></div>

                            <div className="building three"></div>

                            <div className="road"></div>

                            <div className="art-pin">
                                <MapPin size={26} />
                            </div>

                        </div>

                    </div>

                    <div className="floating-card">

                        <Sparkles size={18} />

                        Every report counts

                    </div>

                </div>

            </section>


            {/* =========================================
                MAIN CONTENT
            ========================================= */}

            <main className="layout" id="report">


                {/* COMPLAINT FORM */}

                <section className="form-card">

                    <div className="heading">

                        <div>

                            <span className="eyebrow">
                                CITIZEN REPORT
                            </span>

                            <h2>
                                Submit a complaint
                            </h2>

                        </div>

                        <span className="required">
                            * Required
                        </span>

                    </div>


                    {/* MESSAGE */}

                    {message && (

                        <div className="alert">

                            <Info size={18} />

                            {message}

                        </div>

                    )}


                    {/* SUBMISSION SUCCESS */}

                    {result && (

                        <div className="success">

                            <CheckCircle2 size={26} />

                            <div>

                                <h3>
                                    Complaint submitted successfully!
                                </h3>

                                <p>
                                    Reference ID:
                                    {" "}
                                    {result.complaint_uuid || "Not returned"}
                                </p>

                                {result.complaint_uuid && (

                                    <button
                                        type="button"
                                        className="track-result-button"
                                        onClick={() => {
                                            setActivePage("track");
                                            window.location.hash = "track";
                                        }}
                                    >
                                        Track this complaint
                                    </button>

                                )}

                                <p>
                                    Category: {result.category}
                                </p>

                                <p>
                                    Priority: {result.priority_label}
                                </p>

                                <p>
                                    AI confidence:
                                    {" "}
                                    {result.confidence != null
                                        ? (result.confidence * 100).toFixed(1) + "%"
                                        : "Not available"}
                                </p>

                                {result.duplicate_of && (

                                    <p>
                                        Possible duplicate of complaint
                                        #{result.duplicate_of}.
                                    </p>

                                )}

                                {result.transfer_status && (

                                    <p>
                                        Transfer status: {result.transfer_status}
                                    </p>

                                )}

                            </div>

                        </div>

                    )}


                    {/* FORM */}

                    <form onSubmit={submitComplaint}>


                        {/* DESCRIPTION */}

                        <div className="form-section">

                            <span className="step">
                                01
                            </span>

                            <div className="section-content">

                                <h3>
                                    Describe the issue
                                </h3>

                                <p>
                                    Provide enough information
                                    to understand the problem.
                                </p>

                                <textarea
                                    value={description}
                                    onChange={e =>
                                        setDescription(e.target.value)
                                    }
                                    placeholder="Example: A large pothole near the bus stop is causing two-wheelers to skid..."
                                    minLength={12}
                                    maxLength={2000}
                                    required
                                />

                            </div>

                        </div>


                        {/* LOCATION */}

                        <div className="form-section">

                            <span className="step">
                                02
                            </span>

                            <div className="section-content">

                                <h3>
                                    Where is the issue?
                                </h3>

                                <p>
                                    Search for an address or click
                                    directly on the map.
                                </p>


                                {/* SEARCH */}

                                <div className="search-row">

                                    <input
                                        value={search}
                                        onChange={e =>
                                            setSearch(e.target.value)
                                        }
                                        placeholder="Search area, street or landmark"
                                    />

                                    <button
                                        type="button"
                                        className="secondary-button"
                                        onClick={findLocation}
                                        disabled={loading}
                                    >

                                        <Search size={16} />

                                        Find

                                    </button>

                                </div>


                                {/* CURRENT DEVICE LOCATION */}

                                <button
                                    type="button"
                                    className="gps-button"
                                    onClick={captureDeviceLocation}
                                    disabled={gpsLoading}
                                >
                                    <MapPin size={17} />
                                    {gpsLoading ? "Detecting location..." : "Use My Current Location"}
                                </button>

                                {gpsMessage && (
                                    <p className="gps-message" role="status">
                                        {gpsMessage}
                                    </p>
                                )}

                                {deviceLocation && (
                                    <div className="gps-details">
                                        <CheckCircle2 size={16} />
                                        GPS: {deviceLocation.lat.toFixed(6)}, {deviceLocation.lng.toFixed(6)}
                                        {" Â· "}
                                        Accuracy: Â±{Math.round(deviceLocation.accuracy)} m
                                    </div>
                                )}

                                {/* MAP */}

                                <div className="map-container">

                                    <MapContainer
                                        center={DEFAULT_CENTER}
                                        zoom={13}
                                        className="map"
                                    >

                                        <TileLayer
                                            attribution='&copy; OpenStreetMap contributors'
                                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                        />

                                        <MapEvents
                                            onSelect={selectLocation}
                                        />

                                        <MapRecenter
                                            position={location}
                                        />

                                        {location && (

                                            <Marker
                                                position={[
                                                    location.lat,
                                                    location.lng
                                                ]}
                                                icon={markerIcon}
                                            />

                                        )}

                                    </MapContainer>

                                    <div className="map-hint">

                                        <MapPin size={15} />

                                        Click on the map to select a location

                                    </div>

                                </div>


                                {/* AREA */}

                                <label>
                                    Location / Area *
                                </label>

                                <input
                                    value={area}
                                    onChange={e =>
                                        setArea(e.target.value)
                                    }
                                    placeholder="Selected area"
                                    required
                                />


                                {location && (

                                    <div className="coordinates">

                                        <CheckCircle2 size={15} />

                                        {location.lat.toFixed(6)},

                                        {" "}

                                        {location.lng.toFixed(6)}

                                    </div>

                                )}

                            </div>

                        </div>


                        {/* IMPACT */}

                        <div className="form-section">

                            <span className="step">
                                03
                            </span>

                            <div className="section-content">

                                <h3>
                                    Estimated impact
                                </h3>

                                <p>
                                    How many people are affected?
                                </p>

                                <input
                                    type="number"
                                    min="1"
                                    max="10000"
                                    value={people}
                                    onChange={e =>
                                        setPeople(
                                            Math.max(
                                                1,
                                                Math.min(
                                                    10000,
                                                    Number(e.target.value)
                                                )
                                            )
                                        )
                                    }
                                />

                            </div>

                        </div>


                        {/* IMAGE */}

                        <div className="form-section">

                            <span className="step">
                                04
                            </span>

                            <div className="section-content">

                                <h3>
                                    Supporting photograph
                                </h3>

                                <p>
                                    Optional evidence of the issue.
                                </p>

                                <label className="upload-box">

                                    <Upload size={24} />

                                    <strong>
                                        {photo
                                            ? photo.name
                                            : "Choose a photograph"}
                                    </strong>

                                    <small>
                                        JPG or PNG Â· Maximum 5 MB
                                    </small>

                                    <input
                                        type="file"
                                        accept="image/png,image/jpeg"
                                        onChange={e =>
                                            setPhoto(
                                                e.target.files[0] || null
                                            )
                                        }
                                    />

                                </label>


                                {photo && (

                                    <button
                                        type="button"
                                        className="remove"
                                        onClick={() => setPhoto(null)}
                                    >
                                        Remove photograph
                                    </button>

                                )}

                            </div>

                        </div>


                        {/* SUBMIT */}

                        <div className="submit-row">

                            <div className="privacy">

                                <ShieldCheck size={18} />

                                AI-assisted civic reporting

                            </div>

                            <button
                                className="submit-button"
                                type="submit"
                                disabled={loading}
                            >

                                {loading
                                    ? "Processing..."
                                    : "Submit complaint"}

                                <ArrowRight size={18} />

                            </button>

                        </div>

                    </form>

                </section>


                {/* =========================================
                    SIDE INFORMATION
                ========================================= */}

                <aside className="sidebar" id="process">

                    <div className="side-card">

                        <span className="eyebrow">
                            HOW IT WORKS
                        </span>

                        <h3>
                            From report<br />
                            to resolution.
                        </h3>

                        <div className="process">

                            <div>

                                <span>01</span>

                                <section>

                                    <b>Report received</b>

                                    <p>
                                        Your complaint is stored
                                        in CivicLens.
                                    </p>

                                </section>

                            </div>

                            <div>

                                <span>02</span>

                                <section>

                                    <b>AI-assisted analysis</b>

                                    <p>
                                        Category, priority and
                                        possible duplicates are assessed.
                                    </p>

                                </section>

                            </div>

                            <div>

                                <span>03</span>

                                <section>

                                    <b>Authority review</b>

                                    <p>
                                        Authorities can inspect
                                        and manage the complaint.
                                    </p>

                                </section>

                            </div>

                            <div>

                                <span>04</span>

                                <section>

                                    <b>Resolution</b>

                                    <p>
                                        Progress can be updated
                                        by the responsible team.
                                    </p>

                                </section>

                            </div>

                        </div>

                    </div>


                    {/* TIP */}

                    <div className="side-card tip">

                        <Info size={21} />

                        <div>

                            <b>Help us help your city</b>

                            <p>
                                Include nearby landmarks and
                                select the exact location
                                whenever possible.
                            </p>

                        </div>

                    </div>


                    {/* IMPORTANT */}

                    <div className="side-card note">

                        <ShieldCheck size={20} />

                        <div>

                            <b>Important</b>

                            <p>
                                AI recommendations are decision-support
                                suggestions. Authorities remain
                                responsible for verification and action.
                            </p>

                        </div>

                    </div>

                </aside>

            </main>
            </>)}


            {/* =========================================
                COMPLAINT TRACKING PAGE
            ========================================= */}

            {activePage === "track" && (
                <TrackComplaint
                    key={result?.complaint_uuid || "tracking"}
                    initialReference={result?.complaint_uuid || ""}
                />
            )}


            {/* =========================================
                FOOTER
            ========================================= */}

            <footer>

                <div className="brand">

                    <span className="brand-icon">
                        <Activity />
                    </span>

                    <span>
                        Civic<span className="blue">Lens</span>
                        <small>SMART CITY PLATFORM</small>
                    </span>

                </div>

                <p>
                    Building better cities, together.
                </p>

            </footer>

        </div>

    );

}


