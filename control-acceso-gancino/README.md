# 🚪 Módulo de Control de Acceso (Gancino)
### Proyecto: Sistema de Boletaje para Teatro con Códigos QR (3,000 personas de Aforo)

Este módulo es la **Terminal de Control de Acceso** que utiliza el personal de seguridad en las puertas del teatro para validar los códigos QR de los asistentes en milisegundos.

---

## 👥 Integración con el Equipo

| Integrante | Rol | Conexión con tu módulo |
|---|---|---|
| **Pujota** | 🎟️ 5.000 Boletos | Define los rangos de códigos, zonas (VIP, Platea Baja, etc.) y asientos. |
| **Maldonado** | 📱 Códigos QR | Los códigos QR que él genera son los que tu cámara lee (`TKT-3001`, formato JSON o URLs). |
| **Gancino (Tú)** | 🚪 **Control de Acceso** | **Escanea con cámara / manual, valida boletos, previene reingresos y controla el aforo en tiempo real.** |
| **Jhon** | 🗄️ Base de Datos + Servidor | La terminal tiene un conmutador listo para alternar entre **Modo Local** (pruebas autónomas) y **API Remota** (`fetch('/api/validar')`). |
| **Oña** | 🎨 Interfaz | Estructura visual clara, alertas sonoras y tarjetas de estado grandes para trabajo rápido en puerta. |

---

## 🚀 Cómo Ejecutar

1. Abre el archivo [`index.html`](./index.html) directamente con doble clic en cualquier navegador web moderno (Chrome, Edge, Firefox).
2. **Para activar la cámara**: Haz clic en **"📷 Iniciar Cámara"** y permite el acceso a la cámara web o del celular.
3. **Para pruebas sin cámara**:
   - Puedes usar el recuadro de **"Entrada Manual"** escribiendo `TKT-3001` y presionando Enter.
   - O usar el **"Banco de Pruebas Rápido"** en la parte inferior, haciendo clic en cualquier boleto para ver su QR o simular el escaneo con 1 clic.

---

## ⚡ Casos de Validación Implementados

1. 🟢 **Acceso Concedido (Boleto Válido)**:
   - Pantalla verde luminosa + sonido agradable de confirmación.
   - Muestra nombre del titular, zona, asiento y puerta asignada.
   - Marca el boleto como utilizado con la hora exacta y suma **+1 al Aforo del Teatro (3,000)**.
2. 🔴 **Acceso Denegado (Boleto Ya Usado / Duplicado)**:
   - Pantalla roja + sonido grave de alarma.
   - Muestra a qué hora exacta intentó ingresar anteriormente para detectar fraude.
3. ⚠️ **Boleto Inválido (Código Desconocido / Falso)**:
   - Pantalla amarilla + sonido de advertencia.
   - Detecta entradas falsificadas o códigos no registrados en el sistema.
