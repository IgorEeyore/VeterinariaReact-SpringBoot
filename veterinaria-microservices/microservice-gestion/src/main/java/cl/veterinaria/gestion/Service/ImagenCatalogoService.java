package cl.veterinaria.gestion.Service;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import jakarta.persistence.EntityNotFoundException;

@Service
public class ImagenCatalogoService {

    private static final Set<String> EXTENSIONES_PERMITIDAS = Set.of(
            ".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp"
    );

    private final Path directorioUploads = Paths.get("uploads", "catalogo").toAbsolutePath().normalize();

    public Map<String, String> guardarImagen(MultipartFile archivo) {
        if (archivo == null || archivo.isEmpty()) {
            throw new IllegalArgumentException("Debes seleccionar una imagen válida.");
        }

        String contentType = archivo.getContentType();
        if (contentType == null || !contentType.toLowerCase(Locale.ROOT).startsWith("image/")) {
            throw new IllegalArgumentException("Solo se permiten archivos en formato de imagen.");
        }

        String nombreOriginal = archivo.getOriginalFilename();
        if (nombreOriginal == null || nombreOriginal.isBlank()) {
            nombreOriginal = "imagen.png";
        }

        String soloNombre = Paths.get(nombreOriginal).getFileName().toString();
        String extension = "";
        int puntoIdx = soloNombre.lastIndexOf('.');
        String base = soloNombre;
        if (puntoIdx >= 0) {
            extension = soloNombre.substring(puntoIdx).toLowerCase(Locale.ROOT);
            base = soloNombre.substring(0, puntoIdx);
        }

        if (!EXTENSIONES_PERMITIDAS.contains(extension)) {
            throw new IllegalArgumentException("Formato de imagen no soportado. Usa JPG, PNG, WEBP o GIF.");
        }

        String baseLimpia = base.replaceAll("[^a-zA-Z0-9_-]", "_");
        if (baseLimpia.isBlank()) {
            baseLimpia = "servicio";
        }
        if (baseLimpia.length() > 40) {
            baseLimpia = baseLimpia.substring(0, 40);
        }

        String nombreFinal = UUID.randomUUID().toString().substring(0, 8) + "_" + baseLimpia + extension;

        try {
            Files.createDirectories(directorioUploads);
            Path destino = directorioUploads.resolve(nombreFinal).normalize();
            if (!destino.startsWith(directorioUploads)) {
                throw new IllegalArgumentException("Ruta de archivo no permitida.");
            }

            try (InputStream inputStream = archivo.getInputStream()) {
                Files.copy(inputStream, destino, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new RuntimeException("No se pudo guardar la imagen en el servidor.");
        }

        String rutaPublica = "http://localhost:8080/api/v1/catalogo/imagenes/" + nombreFinal;
        return Map.of(
                "nombreArchivo", nombreFinal,
                "ruta", rutaPublica,
                "rutaRelativa", "uploads/catalogo/" + nombreFinal
        );
    }

    public Resource cargarImagen(String nombreArchivo) {
        if (nombreArchivo == null || nombreArchivo.isBlank()
                || nombreArchivo.contains("..")
                || nombreArchivo.contains("/")
                || nombreArchivo.contains("\\")) {
            throw new IllegalArgumentException("Nombre de archivo inválido.");
        }

        Path rutaArchivo = directorioUploads.resolve(nombreArchivo).normalize();
        if (!rutaArchivo.startsWith(directorioUploads) || !Files.exists(rutaArchivo) || !Files.isRegularFile(rutaArchivo)) {
            throw new EntityNotFoundException("La imagen solicitada no existe.");
        }

        try {
            Resource recurso = new UrlResource(rutaArchivo.toUri());
            if (!recurso.exists() || !recurso.isReadable()) {
                throw new EntityNotFoundException("La imagen solicitada no está disponible.");
            }
            return recurso;
        } catch (MalformedURLException ex) {
            throw new EntityNotFoundException("No se pudo leer la imagen solicitada.");
        }
    }

    public String detectarContentType(String nombreArchivo) {
        try {
            Path rutaArchivo = directorioUploads.resolve(nombreArchivo).normalize();
            String detectado = Files.probeContentType(rutaArchivo);
            if (detectado != null && !detectado.isBlank()) {
                return detectado;
            }
        } catch (IOException ex) {
            // Fallback below
        }
        return "application/octet-stream";
    }
}
