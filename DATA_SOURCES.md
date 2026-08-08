# Data sources and licensing

This document separates the software license from the data and service terms.

## Software

Original source code in this repository is released under the MIT License. Third-party dependencies retain their own licenses.

## OpenStreetMap POI and district data

- Source: OpenStreetMap contributors.
- License: Open Database License (ODbL) 1.0.
- Attribution: `© OpenStreetMap contributors`.
- Changes: OSM tags are mapped into five simplified Chinese POI categories. District relation member ways are assembled into rings, inner rings are assigned to containing outer rings, geometries are validated in PostGIS, and point-on-surface coordinates are calculated for labels.
- Derived files: `scripts/data/`, `scripts/district-rebuild-20260804.sql`, and `database/04-district-boundaries-osm.sql`.

The public district dataset is for WebGIS demonstration only. In particular, the OSM Hannan relation may represent the Wuhan Economic and Technological Development Zone (Hannan District) management scope, while Qingshan may include administrative water. It must not be treated as surveying, cadastral, legal, planning-approval, or emergency-response data.

## Manual seed POI

`database/seed.sql` includes a small manually prepared demonstration dataset so the project can start without calling an external service. It is not an official directory and is not complete.

## Base maps and geocoding

- OpenStreetMap tiles/data: follow the OpenStreetMap copyright, attribution, and tile usage policies.
- Tianditu: users must obtain their own application key and comply with Tianditu service terms. No key is stored in this repository.
- GeoServer: the container image and software are governed by their upstream licenses.

## Data intentionally excluded

Local comparison candidates downloaded from Amap, Tianditu, DataV/GeoAtlas, or other providers are not published here. Their raw responses, converted coordinates, full migration SQL, credentials, and caches are excluded because public redistribution rights are not established by this project. Their absence does not remove the core application; the public build uses the OSM-derived district migration instead.

## Screenshots

Screenshots are project documentation. Where an OpenStreetMap base map is visible, attribution is provided in the README immediately below the image. Do not extract and redistribute third-party map content independently of the applicable provider terms.
