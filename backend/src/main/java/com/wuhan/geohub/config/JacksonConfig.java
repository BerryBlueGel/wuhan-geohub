package com.wuhan.geohub.config;

import com.fasterxml.jackson.core.JsonGenerator;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.JsonSerializer;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializerProvider;
import com.fasterxml.jackson.databind.module.SimpleModule;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.Geometry;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.LineString;
import org.locationtech.jts.geom.LinearRing;
import org.locationtech.jts.geom.MultiLineString;
import org.locationtech.jts.geom.MultiPoint;
import org.locationtech.jts.geom.MultiPolygon;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.Polygon;
import org.locationtech.jts.geom.PrecisionModel;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import java.io.IOException;

/**
 * Jackson configuration for JTS Geometry serialization via GeoJSON format.
 * Serializes JTS Geometry objects as GeoJSON objects compatible with
 * OpenLayers / Leaflet / MapLibre GL JS frontend consumption.
 */
@Configuration
public class JacksonConfig {

    private static final GeometryFactory GEOMETRY_FACTORY = new GeometryFactory(new PrecisionModel(), 4326);

    @Bean
    @Primary
    public ObjectMapper objectMapper() {
        ObjectMapper objectMapper = new ObjectMapper();
        SimpleModule jtsGeoJsonModule = new SimpleModule("JTS-GeoJSON-Module");
        jtsGeoJsonModule.addSerializer(Geometry.class, new GeoJsonGeometrySerializer());
        jtsGeoJsonModule.addDeserializer(Geometry.class, new GeoJsonGeometryDeserializer());
        objectMapper.registerModule(jtsGeoJsonModule);
        return objectMapper;
    }

    // ---------- GeoJSON Serializer ----------

    public static class GeoJsonGeometrySerializer extends JsonSerializer<Geometry> {

        @Override
        public void serialize(Geometry geometry, JsonGenerator gen, SerializerProvider serializers) throws IOException {
            if (geometry == null) {
                gen.writeNull();
                return;
            }
            writeGeometry(geometry, gen);
        }

        private void writeGeometry(Geometry geometry, JsonGenerator gen) throws IOException {
            gen.writeStartObject();
            gen.writeStringField("type", geometry.getGeometryType());
            gen.writeFieldName("coordinates");
            writeCoordinates(geometry, gen);
            if (geometry.getSRID() > 0) {
                gen.writeObjectFieldStart("crs");
                gen.writeStringField("type", "name");
                gen.writeObjectFieldStart("properties");
                gen.writeStringField("name", "EPSG:" + geometry.getSRID());
                gen.writeEndObject();
                gen.writeEndObject();
            }
            gen.writeEndObject();
        }

        private void writeCoordinates(Geometry geometry, JsonGenerator gen) throws IOException {
            if (geometry instanceof Point point) {
                writeCoordinate(point.getCoordinate(), gen);
            } else if (geometry instanceof LineString lineString) {
                writeCoordinateArray(lineString.getCoordinates(), gen);
            } else if (geometry instanceof Polygon polygon) {
                gen.writeStartArray();
                writeCoordinateArray(polygon.getExteriorRing().getCoordinates(), gen);
                for (int i = 0; i < polygon.getNumInteriorRing(); i++) {
                    writeCoordinateArray(polygon.getInteriorRingN(i).getCoordinates(), gen);
                }
                gen.writeEndArray();
            } else if (geometry instanceof MultiPoint multiPoint) {
                writeCoordinateArray(multiPoint.getCoordinates(), gen);
            } else if (geometry instanceof MultiLineString multiLineString) {
                gen.writeStartArray();
                for (int i = 0; i < multiLineString.getNumGeometries(); i++) {
                    writeCoordinateArray(multiLineString.getGeometryN(i).getCoordinates(), gen);
                }
                gen.writeEndArray();
            } else if (geometry instanceof MultiPolygon multiPolygon) {
                gen.writeStartArray();
                for (int i = 0; i < multiPolygon.getNumGeometries(); i++) {
                    Polygon polygon = (Polygon) multiPolygon.getGeometryN(i);
                    gen.writeStartArray();
                    writeCoordinateArray(polygon.getExteriorRing().getCoordinates(), gen);
                    for (int j = 0; j < polygon.getNumInteriorRing(); j++) {
                        writeCoordinateArray(polygon.getInteriorRingN(j).getCoordinates(), gen);
                    }
                    gen.writeEndArray();
                }
                gen.writeEndArray();
            } else {
                gen.writeStartArray();
                for (int i = 0; i < geometry.getNumGeometries(); i++) {
                    writeCoordinates(geometry.getGeometryN(i), gen);
                }
                gen.writeEndArray();
            }
        }

        private void writeCoordinate(Coordinate coord, JsonGenerator gen) throws IOException {
            gen.writeStartArray();
            gen.writeNumber(coord.x);
            gen.writeNumber(coord.y);
            if (!Double.isNaN(coord.z)) {
                gen.writeNumber(coord.z);
            }
            gen.writeEndArray();
        }

        private void writeCoordinateArray(Coordinate[] coords, JsonGenerator gen) throws IOException {
            gen.writeStartArray();
            for (Coordinate coord : coords) {
                writeCoordinate(coord, gen);
            }
            gen.writeEndArray();
        }
    }

    // ---------- GeoJSON Deserializer ----------

    public static class GeoJsonGeometryDeserializer extends JsonDeserializer<Geometry> {

        @Override
        public Geometry deserialize(JsonParser p, DeserializationContext ctxt) throws IOException {
            JsonNode node = p.readValueAsTree();
            return parseGeometry(node);
        }

        private Geometry parseGeometry(JsonNode node) throws IOException {
            if (node == null || node.isNull()) {
                return null;
            }
            String type = node.has("type") ? node.get("type").asText() : null;
            JsonNode coordinates = node.get("coordinates");

            if (type == null || coordinates == null) {
                throw new IOException("Invalid GeoJSON: missing 'type' or 'coordinates'");
            }

            return switch (type) {
                case "Point" -> parsePoint(coordinates);
                case "MultiPoint" -> parseMultiPoint(coordinates);
                case "LineString" -> parseLineString(coordinates);
                case "MultiLineString" -> parseMultiLineString(coordinates);
                case "Polygon" -> parsePolygon(coordinates);
                case "MultiPolygon" -> parseMultiPolygon(coordinates);
                case "GeometryCollection" -> parseGeometryCollection(node);
                default -> throw new IOException("Unsupported GeoJSON geometry type: " + type);
            };
        }

        private Point parsePoint(JsonNode coords) {
            return GEOMETRY_FACTORY.createPoint(parseCoordinate(coords));
        }

        private MultiPoint parseMultiPoint(JsonNode coords) {
            Coordinate[] coordinates = parseCoordinateArray(coords);
            return GEOMETRY_FACTORY.createMultiPoint(coordinates);
        }

        private LineString parseLineString(JsonNode coords) {
            Coordinate[] coordinates = parseCoordinateArray(coords);
            return GEOMETRY_FACTORY.createLineString(coordinates);
        }

        private MultiLineString parseMultiLineString(JsonNode coords) {
            LineString[] lineStrings = new LineString[coords.size()];
            for (int i = 0; i < coords.size(); i++) {
                lineStrings[i] = parseLineString(coords.get(i));
            }
            return GEOMETRY_FACTORY.createMultiLineString(lineStrings);
        }

        private Polygon parsePolygon(JsonNode coords) {
            LinearRing shell = GEOMETRY_FACTORY.createLinearRing(parseCoordinateArray(coords.get(0)));
            LinearRing[] holes = new LinearRing[coords.size() - 1];
            for (int i = 1; i < coords.size(); i++) {
                holes[i - 1] = GEOMETRY_FACTORY.createLinearRing(parseCoordinateArray(coords.get(i)));
            }
            return GEOMETRY_FACTORY.createPolygon(shell, holes);
        }

        private MultiPolygon parseMultiPolygon(JsonNode coords) {
            Polygon[] polygons = new Polygon[coords.size()];
            for (int i = 0; i < coords.size(); i++) {
                polygons[i] = parsePolygon(coords.get(i));
            }
            return GEOMETRY_FACTORY.createMultiPolygon(polygons);
        }

        private Geometry parseGeometryCollection(JsonNode node) throws IOException {
            JsonNode geometries = node.get("geometries");
            if (geometries == null || !geometries.isArray()) {
                throw new IOException("Invalid GeometryCollection: missing 'geometries' array");
            }
            Geometry[] geoms = new Geometry[geometries.size()];
            for (int i = 0; i < geometries.size(); i++) {
                geoms[i] = parseGeometry(geometries.get(i));
            }
            return GEOMETRY_FACTORY.createGeometryCollection(geoms);
        }

        private Coordinate parseCoordinate(JsonNode array) {
            double x = array.get(0).asDouble();
            double y = array.get(1).asDouble();
            if (array.size() > 2) {
                double z = array.get(2).asDouble();
                return new Coordinate(x, y, z);
            }
            return new Coordinate(x, y);
        }

        private Coordinate[] parseCoordinateArray(JsonNode array) {
            Coordinate[] coords = new Coordinate[array.size()];
            for (int i = 0; i < array.size(); i++) {
                coords[i] = parseCoordinate(array.get(i));
            }
            return coords;
        }
    }
}
