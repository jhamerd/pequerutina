# Videos de guía

Los videos van dentro del proyecto, en `public/guias/`, igual que las fotos.

## Cómo subir un video
1. Guárdalo como MP4 (H.264), con el nombre exacto de la dinámica, por ejemplo `torre-vasos.mp4`.
2. Cópialo a `C:\Users\Jhamer\Documents\pequerutina\public\guias\`.
3. En PowerShell:

```powershell
cd C:\Users\Jhamer\Documents\pequerutina
git add -A
git commit -m "Nuevo video"
git push
```

El video aparece solo en esa dinámica, en lugar de la imagen. No hay que tocar código.

## Formato
- Horizontal 4:3 (uno 16:9 se ve con franjas), 720p.
- De 30 a 45 segundos y **menos de 5 MB**. Si pesa más, comprímelo (por ejemplo, con HandBrake).
- Con texto en pantalla: muchos padres lo verán sin sonido.

## Nombres de las 12 dinámicas gratis
`animales-sonidos`, `baile-pausa`, `camino-cinta`, `cancion-nueva`, `cuento-senala`, `instrumentos-cocina`,
`manitos`, `meter-sacar`, `mural`, `pelota-medias`, `titeres-media`, `torre-vasos`

## Ten en cuenta
- Los videos quedan públicos para quien tenga el enlace.
- Si el catálogo de videos crece mucho, conviene pasarlos a un servicio de video.
