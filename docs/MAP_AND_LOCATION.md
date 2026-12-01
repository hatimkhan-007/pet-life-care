# Map and Location

- **Rendering**: Leaflet via React Leaflet with OpenStreetMap tiles; attribution is shown. No API key or paid service.
- **Default position**: seeded as an *approximate* point near Raiwind Road (31.4004, 74.2146). It is **not** a verified clinic coordinate (`isVerified = false`), and the public pages say "pin is approximate" until an administrator verifies it.
- **Updating** (Admin → Location): drag the marker, click the map, type coordinates, or search an address. Search goes to the backend (`GET /admin/location/geocode`), which calls OpenStreetMap Nominatim with an identifying `User-Agent` (`GEOCODER_USER_AGENT`), rate-limited to 10/min. No private geocoding key exists in the frontend. Tick "I confirmed the pin is exactly on the clinic", then save; the public site updates (query cache invalidated).
- **Validation**: latitude −90…90, longitude −180…180 (API and database), zoom 3–19. Changes are audit-logged.
- **Usage policy**: Nominatim and the public tile server are for light use. For heavy traffic, switch to a commercial tile/geocoding provider and keep its key on the server.
