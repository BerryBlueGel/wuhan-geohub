package com.wuhan.geohub.config.typehandler;

import org.apache.ibatis.type.BaseTypeHandler;
import org.apache.ibatis.type.JdbcType;
import org.apache.ibatis.type.MappedJdbcTypes;
import org.apache.ibatis.type.MappedTypes;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Polygon;
import org.locationtech.jts.geom.PrecisionModel;
import org.locationtech.jts.io.WKBReader;
import org.locationtech.jts.io.WKBWriter;
import org.postgresql.util.PGobject;

import java.sql.CallableStatement;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

@MappedTypes(Polygon.class)
@MappedJdbcTypes(JdbcType.OTHER)
public class JtsPolygonTypeHandler extends BaseTypeHandler<Polygon> {

    private static final GeometryFactory GEOMETRY_FACTORY = new GeometryFactory(new PrecisionModel(), 4326);

    @Override
    public void setNonNullParameter(PreparedStatement ps, int i, Polygon parameter, JdbcType jdbcType) throws SQLException {
        WKBWriter wkbWriter = new WKBWriter(2, true);
        byte[] wkb = wkbWriter.write(parameter);

        PGobject pgObject = new PGobject();
        pgObject.setType("geometry");
        pgObject.setValue(encodeHexString(wkb));
        ps.setObject(i, pgObject);
    }

    @Override
    public Polygon getNullableResult(ResultSet rs, String columnName) throws SQLException {
        return parsePolygon(rs.getString(columnName));
    }

    @Override
    public Polygon getNullableResult(ResultSet rs, int columnIndex) throws SQLException {
        return parsePolygon(rs.getString(columnIndex));
    }

    @Override
    public Polygon getNullableResult(CallableStatement cs, int columnIndex) throws SQLException {
        return parsePolygon(cs.getString(columnIndex));
    }

    private Polygon parsePolygon(String hexWkb) throws SQLException {
        if (hexWkb == null) {
            return null;
        }
        try {
            byte[] wkb = hexStringToByteArray(hexWkb);
            WKBReader wkbReader = new WKBReader(GEOMETRY_FACTORY);
            org.locationtech.jts.geom.Geometry geom = wkbReader.read(wkb);
            if (geom instanceof Polygon) {
                return (Polygon) geom;
            }
            return null;
        } catch (Exception e) {
            throw new SQLException("Failed to parse Polygon from WKB hex string: " + hexWkb, e);
        }
    }

    private static String encodeHexString(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02X", b));
        }
        return sb.toString();
    }

    private static byte[] hexStringToByteArray(String hex) {
        int len = hex.length();
        byte[] data = new byte[len / 2];
        for (int i = 0; i < len; i += 2) {
            data[i / 2] = (byte) ((Character.digit(hex.charAt(i), 16) << 4)
                    + Character.digit(hex.charAt(i + 1), 16));
        }
        return data;
    }
}
