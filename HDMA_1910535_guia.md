# Guía de Estudio y Ejercicios

**Unidad de Aprendizaje:** Tecnologías Computacionales I (Clave LINC49)

**Nombre del alumno:** Miguel Angel Hernández Díaz

**Nombre del maestro:** Dr. José Antonio Hernández Servín

## 1. Cómputo en la nube

### Ejercicio 1.1. Clasificación de servicios

Para cada caso indique el modelo de servicio (IaaS, PaaS, SaaS o FaaS) y el modelo de despliegue. Justifique en una línea los casos que podrían clasificarse de más de una forma.

* **(a) Una universidad renta máquinas virtuales en un proveedor público e instala ahí su propio sistema de control escolar.**

  * **Modelo de servicio:** IaaS (Infraestructura como servicio)

  * **Modelo de despliegue:** Nube pública

* **(b) Un hospital usa un clúster de OpenStack en su propio centro de datos, que sólo usan sus áreas internas.**

  * **Modelo de servicio:** IaaS (Infraestructura como servicio)

  * **Modelo de despliegue:** Nube privada

* **(c) Varias alcaldías comparten una plataforma de trámites operada por el gobierno estatal.**

  * **Modelo de servicio:** SaaS (Software como servicio) o PaaS (Plataforma como servicio)

  * **Modelo de despliegue:** Nube comunitaria

  * **Justificación:** Se trata de una SaaS si solo se ofrece solamente el software terminado de trámites como servicio. Se trata de una PaaS si el gobierno estatal también les brinda las herramientas de desarrollo y despliegue para sus propios trámites o formularios.

* **(d) Un equipo sube su código Python y la plataforma lo ejecuta cada vez que llega un archivo a un bucket.**

  * **Modelo de servicio:** FaaS (Función como servicio)

  * **Modelo de despliegue:** Nube Pública

* **(e) Una empresa usa correo y procesador de textos web por suscripción.**

  * **Modelo de servicio:** SaaS (Software como servicio)

  * **Modelo de despliegue:** Nube Pública

* **(f) Una tienda tiene su base de datos en un centro de datos propio y usa un proveedor público para absorber la demanda del Buen Fin.**

  * **Modelo de servicio:** IaaS (Infraestructura como servicio) o PaaS (Plataforma como servicio)

  * **Modelo de despliegue:** Nube Híbrida

  * **Justificación:** Es IaaS si solo se rentan servidores y PaaS si utilizan servicios para administrar la sobrecarga en la nube.

### Ejercicio 1.2. Disponibilidad compuesta

Una aplicación web tiene tres componentes en serie: un proxy Nginx ($A = 99.9\%$), una API y una base de datos ($A = 99.95\%$). Cada instancia de la API tiene $A = 99.5\%$.

* **(a) Calcule la disponibilidad del sistema con una instancia de la API y el tiempo de caída esperado en un mes de 30 días, en minutos.**
  

  $$
  A = \prod A_i
  $$

  $$
  A_{\text{sistema}} = A_{\text{Nginx}} \times A_{\text{API}} \times A_{\text{BD}}
  $$

  $$
  A_{\text{sistema}} = 0.999 \times 0.995 \times 0.9995 = 0.993508 \quad (99.3508\%)
  $$

  $$
  \text{Indisponibilidad} = 1 - A_{\text{sistema}} = 1 - 0.993508 = 0.006492
  $$

  
  Tomando en cuenta que 30 días son $43,200\text{ minutos}$:
  

  $$
  \text{Tiempo de caída} = 0.006492 \times 43,200\text{ min} = 280.45\text{ minutos} \approx 4\text{ horas y } 40\text{ minutos}
  $$

* **(b) Repita el cálculo con dos réplicas independientes de la API detrás del proxy.**
  Para dos componentes redundantes en paralelo $A = 1 - \prod (1 - A_i)$:
  

  $$
  A_{\text{API\_2}} = 1 - (1 - 0.995)^2 = 1 - (0.005)^2 = 1 - 0.000025 = 0.999975 \quad (99.9975\%)
  $$

  $$
  A_{\text{sistema\_2}} = 0.999 \times 0.999975 \times 0.9995 = 0.998476 \quad (99.8476\%)
  $$

  $$
  \text{Indisponibilidad} = 1 - 0.998476 = 0.001524
  $$

  $$
  \text{Tiempo de caída} = 0.001524 \times 43,200\text{ min} = 65.86\text{ minutos} \approx 1\text{ hora y } 6\text{ minutos}
  $$

* **(c) Con dos réplicas de la API, ¿cuál componente limita ahora la disponibilidad? Proponga una mejora y explique por qué duplicar la base de datos no equivale a multiplicar las probabilidades de falla como se hizo con la API.**
  Al duplicar la API el componente con menor disponibilidad es el proxy Nginx ($99.9\%$) que limita al sistema. Se puede aplicar redundancia en la capa del proxy. Esto no se puede realizar en la base de datos ya que es complicado mantener la consistencia de datos entre varios servidores. Un servidor proxy se puede escalar fácilmente porque es stateless (no guarda datos que deban sincronizarse).

### Ejercicio 1.3. Volumen de datos IoT y cómputo en el borde

Una red agrícola tiene $5,000$ sensores. Cada uno envía una lectura de $200\text{ bytes}$ cada $10\text{ segundos}$, y el protocolo agrega un $30\%$ de sobrecarga.

* **(a) Calcule el volumen diario (GB) y anual (TB) que llega a la nube, y el ancho de banda promedio en Mbps. Use unidades decimales.**

  * Tamaño del mensaje con sobrecarga: $200 \times 1.3 = 260\text{ bytes}$

  * Lecturas al día: $86,400\text{ s} / 10\text{ s} = 8,640\text{ lecturas/día}$

  * Lecturas totales al día: $5,000 \times 8,640 = 43,200,000\text{ lecturas/día}$

  * Volumen diario: $43,200,000\text{ lecturas/día} \times 260\text{ bytes} = 11,232,000,000\text{ bytes}$
    

    $$
    \text{Volumen diario (GB)} = \frac{11,232,000,000}{10^9} = 11.232\text{ GB/día}
    $$

    $$
    \text{Volumen anual} = 11,232,000,000\text{ bytes/día} \times 365\text{ días} = 4,099,680,000,000\text{ bytes}
    $$

    $$
    \text{Volumen anual (TB)} = \frac{4,099,680,000,000}{10^{12}} = 4.0997\text{ TB/año} \approx 4.10\text{ TB/año}
    $$

  * Ancho de banda promedio en Mbps:
    

    $$
    \text{Bits por día} = 11,232,000,000\text{ bytes} \times 8 = 89,856,000,000\text{ bits/día}
    $$

    $$
    \text{Tasa de bits (bps)} = \frac{89,856,000,000\text{ bits}}{86,400\text{ segundos}} = 1,040,000\text{ bps}
    $$

    $$
    \text{Ancho de banda} = \frac{1,040,000}{10^6} = 1.04\text{ Mbps}
    $$

* **(b) Se instala un gateway de borde que agrega las lecturas de cada sensor en un mensaje por minuto de 120 bytes útiles (mínimo, máximo, promedio y marca de tiempo), con la misma sobrecarga. Calcule el nuevo volumen diario y el factor de reducción.**
  

  $$
  \text{Nuevo mensaje} = 120\text{ bytes} \times 1.30 = 156\text{ bytes}
  $$

  $$
  \text{Mensajes/día/sensor} = 24 \times 60 = 1,440\text{ mensajes/día}
  $$

  $$
  \text{Mensajes totales/día} = 5,000 \times 1,440 = 7,200,000\text{ mensajes/día}
  $$

  $$
  \text{Nuevo volumen diario} = 7,200,000 \times 156\text{ bytes} = 1,123,200,000\text{ bytes}
  $$

  $$
  \text{Nuevo volumen diario} = \frac{1,123,200,000}{10^9} = 1.1232\text{ GB/día}
  $$

  $$
  \text{Factor de reducción} = \frac{\text{Volumen original}}{\text{Nuevo volumen}} = \frac{11.232\text{ GB}}{1.1232\text{ GB}} = 10 \quad (\text{Reducción del } 90\%)
  $$

* **(c) Mencione dos riesgos de la agregación en el borde y una condición en la que no sería aceptable.**

  * **Riesgos:**

    1. **SPOF (Punto Único de Falla):** Si el Gateway sufre un fallo se perdería toda la información de los $5,000$ sensores.

    2. **Pérdida de precisión** al promediar o resumir lecturas (se pierde granularidad de eventos puntuales).

  * **Condición no aceptable:** No es aceptable en sistemas donde un retardo de 1 minuto o pérdida de lecturas pueda provocar daños irreversibles, como en un sistema de seguridad industrial crítica o de alerta temprana sísmica/médica.

### Ejercicio 1.4. Responsabilidad compartida ante un incidente

Una startup despliega su API en máquinas virtuales de un proveedor IaaS. Ocurren tres incidentes: (i) falla un disco físico del proveedor; (ii) un atacante explota una vulnerabilidad de OpenSSL que no se parcheó en el SO de la VM; (iii) un bucket de almacenamiento con respaldos queda configurado como público.

* **(i) Falla un disco físico del proveedor:** El responsable es el **proveedor de la IaaS** ya que es el responsable del hardware y la infraestructura física.

* **(ii) Vulnerabilidad de OpenSSL sin parchear en el SO de la VM:** El responsable es el **cliente** ya que en IaaS el cliente administra el SO y las aplicaciones instaladas en la VM.

* **(iii) Bucket de almacenamiento configurado como público:** El responsable es el **cliente** ya que los permisos y la configuración de políticas de acceso son decisión de él.

* **Cambio en (ii) al migrar a FaaS y SaaS:** Si en el caso (ii) se migrara a FaaS y SaaS la responsabilidad sería del **proveedor**. En SaaS la aplicación entera depende del proveedor. Y en FaaS el proveedor administra el SO y el entorno de ejecución; el cliente solo proporciona el código de la función.

* **Por qué (iii) sigue siendo del cliente:** En todos los modelos el proveedor es quien suministra las herramientas de seguridad y control de acceso, pero es el cliente quien decide qué recursos hace públicos o privados (configuración de datos y permisos).

## 2. Contenedores y orquestadores

### Ejercicio 2.1. Diagnóstico de un Dockerfile

Analice el siguiente Dockerfile de una API en FastAPI. Tiempos medidos: `apt-get` $90\text{ s}$, `pip install` $120\text{ s}$ y el resto despreciable.

* **(a) Un desarrollador cambia una línea de `app/main.py` y reconstruye. ¿Qué capas se reconstruyen y cuánto tarda? Reordene el archivo para que el mismo cambio tarde menos de** $5\text{ s}$**.**
  Se reconstruye la capa donde se invalida la caché y todas las capas posteriores. Por lo tanto, se reconstruyen las líneas 3, 4, 5, 6 y 7, tardando aproximadamente $210\text{ s}$ ($90\text{ s} + 120\text{ s}$). Al copiar todo el proyecto antes de instalar paquetes se obliga a Docker a reinstalar todo cada vez que se hace cualquier cambio en el código de Python.

  ```
  FROM python:3.12-slim
  WORKDIR /code
  # 1. Instalar dependencias del sistema primero (casi nunca cambian)
  RUN apt-get update && apt-get install -y gcc libpq-dev && rm -rf /var/lib/apt/lists/*
  # 2. Copiar e instalar solo las librerías de Python
  COPY requirements.txt .
  RUN pip install --no-cache-dir -r requirements.txt
  # 3. Copiar el resto del código al final (cambia constantemente)
  COPY . .
  CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
  
  ```

  De esta forma se reduce el tiempo a solo $2\text{ segundos}$ aproximadamente.

* **(b) Explique por qué la línea 6 no reduce el tamaño de la imagen y corríjala.**

  * **Explicación:** En Docker, cada instrucción `RUN` crea una capa inmutable de solo lectura en el sistema de archivos (UnionFS / overlay2). Cuando `apt-get update` descarga las listas en la capa 4, esos archivos quedan grabados permanentemente en el historial de esa capa. Ejecutar `rm -rf /var/lib/apt/lists/*` en una instrucción `RUN` separada (capa 6) solo crea una capa superior con marcas de borrado (*whiteout files*) que ocultan los archivos, pero el espacio ocupado en la capa 4 sigue intacto dentro de la imagen final.

  * **Corrección:** Encadenar la actualización, instalación y limpieza en una misma instrucción `RUN`:

    ```
    RUN apt-get update && apt-get install -y --no-install-recommends gcc libpq-dev \
        && rm -rf /var/lib/apt/lists/*
    
    ```

* **(c) Con la forma shell de `CMD`, `docker stop` tarda siempre unos** $10\text{ s}$ **en detener el contenedor. Explique la causa (piense en qué proceso es el PID 1) y corríjala.**

  * **Causa:** Al usar la forma *shell* (`CMD uvicorn ...`), Docker envuelve el comando dentro de `/bin/sh -c "uvicorn ..."`. Esto hace que el intérprete de comandos `/bin/sh` tome el **PID 1** dentro del contenedor, mientras que `uvicorn` se ejecuta como un subproceso hijo. Cuando se ejecuta `docker stop`, Docker envía la señal `SIGTERM` al PID 1 (`/bin/sh`), el cual por defecto no reenvía señales POSIX a sus procesos hijos. Al no recibir la señal de cierre elegante, `uvicorn` sigue corriendo hasta que vence el tiempo de gracia por defecto ($10\text{ s}$) y Docker fuerza su terminación con `SIGKILL`.

  * **Corrección:** Usar la forma *exec* (array JSON) para que `uvicorn` se ejecute directamente como PID 1 y reciba `SIGTERM`:

    ```
    CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
    
    ```

* **(d) Proponga una construcción multietapa (*multi-stage*) que elimine `gcc` de la imagen final, y un `.dockerignore` mínimo.**

  **Dockerfile multietapa:**

  ```
  # Etapa 1: Construcción (Builder)
  FROM python:3.12-slim AS builder
  WORKDIR /build
  RUN apt-get update && apt-get install -y --no-install-recommends gcc libpq-dev \
      && rm -rf /var/lib/apt/lists/*
  COPY requirements.txt .
  RUN pip wheel --no-cache-dir --no-deps --wheel-dir /build/wheels -r requirements.txt
  
  # Etapa 2: Producción (Runtime ligero sin compiladores)
  FROM python:3.12-slim
  WORKDIR /code
  # Solo se instala la librería cliente de runtime (libpq5), sin gcc ni cabeceras -dev
  RUN apt-get update && apt-get install -y --no-install-recommends libpq5 \
      && rm -rf /var/lib/apt/lists/*
  COPY --from=builder /build/wheels /wheels
  RUN pip install --no-cache /wheels/* && rm -rf /wheels
  COPY . .
  CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
  
  ```

  **`.dockerignore` mínimo:**

  ```
  .git
  .gitignore
  __pycache__
  *.pyc
  .venv
  venv
  .env
  .pytest_cache
  Dockerfile
  docker-compose.yml
  
  ```

### Ejercicio 2.2. Reparto de CPU con cgroups

En un anfitrión con $2\text{ núcleos}$ ($2.0\text{ CPU}$ totales) se ejecutan tres contenedores intensivos en CPU: $A$ con `--cpu-shares 1024`, $B$ con $2048$ y $C$ con $512$.

* **(a) Si los tres procesos son multihilo y siempre tienen trabajo, ¿qué fracción de núcleo recibe cada uno?**
  Suma total de pesos: $W_{\text{total}} = 1024 + 2048 + 512 = 3584$.

  Como son multihilo, pueden aprovechar todos los núcleos disponibles ($2\text{ núcleos}$):

  * **Contenedor A:** $\frac{1024}{3584} = \frac{2}{7} \approx 28.57\%$ del sistema $\rightarrow \frac{2}{7} \times 2\text{ núcleos} = 0.571\text{ núcleos}$.

  * **Contenedor B:** $\frac{2048}{3584} = \frac{4}{7} \approx 57.14\%$ del sistema $\rightarrow \frac{4}{7} \times 2\text{ núcleos} = 1.143\text{ núcleos}$.

  * **Contenedor C:** $\frac{512}{3584} = \frac{1}{7} \approx 14.29\%$ del sistema $\rightarrow \frac{1}{7} \times 2\text{ núcleos} = 0.286\text{ núcleos}$.

* **(b) Repita el cálculo si cada proceso es de un solo hilo.**
  Un proceso de un solo hilo tiene un tope físico de $1.0\text{ núcleo}$. En el cálculo anterior, $B$ requería $1.143\text{ núcleos}$, por lo que queda topado a $1.0\text{ núcleo}$ y deja un excedente de $1.0\text{ núcleo}$ para repartir proporcionalmente entre $A$ ($1024$) y $C$ ($512$):

  * Nuevo peso combinado $(A + C) = 1024 + 512 = 1536$.

  * **Contenedor B:** $1.000\text{ núcleo}$ ($100\%$ de 1 núcleo).

  * **Contenedor A:** $\frac{1024}{1536} \times 1\text{ núcleo} = \frac{2}{3} \approx 0.667\text{ núcleos}$.

  * **Contenedor C:** $\frac{512}{1536} \times 1\text{ núcleo} = \frac{1}{3} \approx 0.333\text{ núcleos}$.

* **(c) ¿Qué recibe A si B y C están ociosos? Compare con `--cpus 0.5`.**

  * Con `--cpu-shares`: Dado que los *shares* solo actúan cuando existe contención de CPU, si $B$ y $C$ están ociosos, $A$ **recibe todo el tiempo de CPU que pueda consumir** (hasta $1.0\text{ núcleo}$ si es monohilo o los $2.0\text{ núcleos}$ completos si es multihilo).

  * Comparación con `--cpus 0.5`: La bandera `--cpus` establece un **límite estricto (techo duro)** mediante cuotas CFS. Aunque $B$ y $C$ estén completamente ociosos, $A$ nunca podrá superar el $50\%$ de $1\text{ núcleo}$ ($0.5\text{ núcleos}$).

* **(d) Escriba los valores de `--cpu-period` y `--cpu-quota` equivalentes a `--cpus 1.5`.**
  Usando el periodo estándar de Linux CFS ($100,000\ \mu\text{s}$):

  * `--cpu-period=100000`

  * `--cpu-quota=150000` (ya que $\frac{150,000}{100,000} = 1.5\text{ núcleos}$).

### Ejercicio 2.3. Planificación de memoria y bin packing

Un servicio corre con Gunicorn y 4 workers Uvicorn. Cada worker usa $150\text{ MB}$ en estado estable y el proceso maestro $60\text{ MB}$.

* **(a) Proponga un límite `--memory` con un margen de** $25\%$ **y explique qué ocurre si el contenedor lo rebasa.**

  * Consumo base: $60\text{ MB} + (4 \times 150\text{ MB}) = 660\text{ MB}$.

  * Con margen del $25\%$: $660\text{ MB} \times 1.25 = 825\text{ MB}$ (en la práctica se redondea a un valor estándar como `832m` u `850m`; matemáticamente son $825\text{ MB}$).

  * **Si rebasa el límite:** El *OOM Killer* (*Out-Of-Memory Killer*) del kernel de Linux interviene de inmediato, termina un proceso dentro del cgroup (generalmente un worker o el maestro) y Docker detiene el contenedor con el código de salida `137` (`OOMKilled`).

* **(b) El clúster tiene nodos de** $4\text{ GB}$ **(**$4096\text{ MB}$**), de los cuales** $0.5\text{ GB}$ **(**$512\text{ MB}$**) están reservados para el SO y el agente. ¿Cuántas réplicas caben por nodo? ¿Cuántos nodos se necesitan para 14 réplicas, si debe sobrevivir la caída de un nodo sin perder capacidad?**

  * Memoria disponible para contenedores por nodo: $4096\text{ MB} - 512\text{ MB} = 3584\text{ MB}$ (o en decimal: $4.0 - 0.5 = 3.5\text{ GB} = 3500\text{ MB}$).

  * Réplicas por nodo: $\left\lfloor \frac{3584\text{ MB}}{825\text{ MB}} \right\rfloor = \lfloor 4.34 \rfloor = \mathbf{4\text{ réplicas por nodo}}$ (con unidades decimales: $\lfloor 3500 / 825 \rfloor = 4$).

  * Nodos necesarios para $14\text{ réplicas}$ activos: $\left\lceil \frac{14}{4} \right\rceil = 4\text{ nodos}$ (dan capacidad para $16\text{ réplicas}$).

  * Para tolerar la caída de $1\text{ nodo}$ ($N+1$): Se requieren $4 + 1 = \mathbf{5\text{ nodos}}$ en total (si cae 1, quedan 4 nodos activos con capacidad de $4 \times 4 = 16 \ge 14\text{ réplicas}$).

* **(c) Grubor advierte sobre el "efecto cascada" de aumentar las asignaciones de recursos. Explíquelo con este ejemplo si el límite sube a** $1\text{ GB}$ **(**$1024\text{ MB}$**).**
  Si por precaución excesiva subimos el límite a $1\text{ GB}$ ($1024\text{ MB}$), en los $3.5\text{ GB}$ disponibles de cada nodo ahora solo caben $\lfloor 3.5 / 1 \rfloor = \mathbf{3\text{ réplicas por nodo}}$. Para mantener las $14\text{ réplicas}$ + tolerancia a 1 falla, ahora necesitamos $\lceil 14 / 3 \rceil + 1 = 5 + 1 = \mathbf{6\text{ nodos}}$ (un incremento del $20\%$ en infraestructura). Además, como el uso real sigue siendo de $660\text{ MB}$, cada nodo desperdicia más de $1.5\text{ GB}$ de RAM ociosa (*bin packing* ineficiente), elevando costos y reduciendo la densidad del clúster.

### Ejercicio 2.4. Volúmenes y permisos UID/GID

Una imagen ejecuta su proceso como `USER app`, que tiene UID `1000`. El operador ejecuta:
`docker run -v /srv/uploads:/data/uploads mi-api:1.0`
El directorio `/srv/uploads` del anfitrión pertenece a `root:root` con permisos `755`. La API falla con `Permission denied` al escribir.

* **(a) Explique la causa en términos de UID numéricos.**
  Los contenedores comparten el kernel del anfitrión, por lo que el control de acceso a archivos se evalúa mediante **UID y GID numéricos**, ignorando los nombres de usuario. El directorio `/srv/uploads` del anfitrión pertenece al **UID `0`** (`root`) con permisos `rwxr-xr-x` (`755`), lo que otorga escritura únicamente al UID `0`. Al montar el directorio dentro del contenedor, el proceso `app` se ejecuta con **UID `1000`**, el cual cae en la categoría de "otros" (`r-x`, solo lectura y ejecución), provocando que el kernel deniegue cualquier operación de escritura.

* **(b) Proponga dos correcciones adecuadas y explique por qué `chmod 777` es una mala corrección.**

  * **Corrección 1:** Cambiar la propiedad del directorio en el anfitrión al UID `1000` (y GID `1000`):

    ```
    sudo chown -R 1000:1000 /srv/uploads
    
    ```

  * **Corrección 2:** Ejecutar el contenedor pasando explícitamente el UID/GID propietario del directorio del anfitrión (si el directorio pertenece a otro usuario dedicado, ej. `1005:1005`):

    ```
    docker run --user 1005:1005 -v /srv/uploads:/data/uploads mi-api:1.0
    
    ```

  * **Por qué `chmod 777` es mala corrección:** Otorga permisos totales de lectura, escritura y ejecución a **cualquier usuario o proceso** del sistema anfitrión y de cualquier otro contenedor. Si un atacante compromete otro servicio de bajos privilegios en el host, podrá modificar, borrar o inyectar archivos maliciosos en `/srv/uploads`.

* **(c) ¿Por qué el problema no ocurre si se usa un volumen nombrado vacío en lugar del montaje bind, siempre que la imagen ya contenga `/data/uploads` con dueño `app`?**
  Cuando Docker monta un **volumen nombrado vacío** sobre un directorio existente dentro de la imagen (`/data/uploads`), Docker inicializa automáticamente el volumen copiando el contenido, la estructura y **los metadatos de propiedad y permisos (UID `1000:1000`)** que existían en esa ruta dentro de la imagen. En contraste, un montaje *bind* sobrepone directamente el directorio del anfitrión tal como está, ocultando los permisos originales de la imagen.

### Ejercicio 2.5. Depuración de un Deployment y Service en Kubernetes

Identifique cinco problemas, explique la consecuencia de cada uno y proponga su corrección. Explique en particular por qué una sonda de liveness que consulta la base de datos puede causar una falla en cascada.

1. **Discrepancia en el selector del `Service` (Línea 21):**

   * **Problema:** El `Service` selecciona `app: api`, mientras que los Pods del `Deployment` tienen la etiqueta `app: api-web`.

   * **Consecuencia:** El `Service` no encuentra ningún Pod coincidente (lista de *Endpoints* vacía), por lo que `curl http://api/` falla por conexión rechazada o *timeout*.

   * **Corrección:** Cambiar el selector del `Service` a `selector: { app: api-web }`.

2. **Puerto destino incorrecto en el `Service` (Línea 22):**

   * **Problema:** `targetPort: 80` no coincide con el puerto en el que escucha el contenedor (`containerPort: 8000`).

   * **Consecuencia:** Aunque los selectores coincidan, el tráfico enviado al `Service` se redirige al puerto `80` del Pod donde no hay ningún proceso escuchando.

   * **Corrección:** Cambiar a `ports: [ { port: 80, targetPort: 8000 } ]`.

3. **Uso de etiqueta mutable `:latest` en la imagen (Línea 11):**

   * **Problema:** `image: registro.mx/api:latest` con política por defecto (`IfNotPresent`).

   * **Consecuencia:** Kubernetes puede ejecutar versiones distintas del código en diferentes nodos si algunos nodos ya tenían cacheados un `:latest` anterior, rompiendo la reproducibilidad y dificultando los *rollbacks*.

   * **Corrección:** Usar etiquetas inmutables versionadas (ej. `registro.mx/api:v1.4.2`) o digests SHA256.

4. **Ausencia de `readinessProbe` (Líneas 13–14):**

   * **Problema:** Solo existe `livenessProbe` y falta `readinessProbe`.

   * **Consecuencia:** Durante un despliegue (*rolling update*), Kubernetes envía tráfico de usuarios a los Pods nuevos inmediatamente en cuanto arranca el contenedor, antes de que Uvicorn esté listo para atender peticiones, provocando errores `502 Bad Gateway`.

   * **Corrección:** Agregar una `readinessProbe` apuntando a un endpoint ligero de salud de la aplicación (ej. `/healthz` o `/ready`).

5. **Uso de `livenessProbe` verificando una dependencia externa (`/salud-bd`) y falla en cascada:**

   * **Problema:** La sonda `livenessProbe` consulta `/salud-bd` (que verifica la base de datos).

   * **Consecuencia (Falla en cascada):** Si la base de datos sufre una lentitud temporal o microcorte, todos los Pods de la API fallan su `livenessProbe` al mismo tiempo. Kubernetes interpreta que los contenedores están muertos y los reinicia simultáneamente. Al arrancar de nuevo en masa, todos los Pods bombardean a la base de datos con nuevas conexiones simultáneas, saturándola aún más e impidiendo que se recupere (ciclo infinito de reinicios y caída total).

   * **Corrección:** La `livenessProbe` debe comprobar únicamente que el proceso de la API no esté bloqueado (un endpoint local sin dependencias externas), dejando la verificación de la BD para métricas o una `readinessProbe` bien calibrada.

### Ejercicio 2.6. Aritmética de actualizaciones progresivas

* **(a) Un Deployment tiene `replicas: 10`, `maxSurge: 25%` y `maxUnavailable: 25%`. Kubernetes redondea hacia arriba el surge y hacia abajo la indisponibilidad. ¿Cuál es el número máximo de Pods simultáneos y el mínimo de Pods disponibles durante la actualización?**

  * $\text{Surge} = \lceil 10 \times 0.25 \rceil = \lceil 2.5 \rceil = 3\text{ Pods adicionales}$.

  * $\text{Unavailable} = \lfloor 10 \times 0.25 \rfloor = \lfloor 2.5 \rfloor = 2\text{ Pods no disponibles}$.

  * **Máximo de Pods simultáneos:** $10 + 3 = \mathbf{13\text{ Pods}}$.

  * **Mínimo de Pods disponibles:** $10 - 2 = \mathbf{8\text{ Pods}}$.

* **(b) En Docker Swarm, un servicio con 12 réplicas se actualiza con `--update-parallelism 3 --update-delay 15s`. Cada tarea tarda** $20\text{ s}$ **en reemplazarse y quedar sana. Estime la duración total de la actualización.**

  * Número de lotes (olas): $\frac{12\text{ réplicas}}{3\text{ por lote}} = 4\text{ lotes}$.

  * Cada lote tarda $20\text{ s}$ en completarse y quedar sano, seguido de una espera de $15\text{ s}$ (`--update-delay`) antes de iniciar el siguiente lote (no hay espera después del último lote, es decir, $3\text{ esperas}$):
    

    $$
    \text{Duración total} = (4 \times 20\text{ s}) + (3 \times 15\text{ s}) = 80\text{ s} + 45\text{ s} = \mathbf{125\text{ segundos}} \ (2\text{ min } 5\text{ s})
    $$

* **(c) La versión nueva cambia el nombre de un campo en la respuesta JSON. Explique qué problema aparece durante (b) y cómo lo resuelve un despliegue blue-turquoise-green (Grubor, Cap. 7).**

  * **Problema durante (b):** Durante la actualización progresiva conviven réplicas de la versión vieja (que devuelven el campo antiguo) y réplicas de la versión nueva (que devuelven el campo renombrado). Los clientes recibirán respuestas inconsistentes según qué contenedor atienda su petición, provocando errores de parseo en el frontend o consumidores de la API.

  * **Solución con despliegue *Blue-Turquoise-Green*:** En lugar de cortar abruptamente, se despliega primero una versión intermedia de transición (**Turquoise**) que mantiene retrocompatibilidad emitiendo **ambos campos** en el JSON (el antiguo y el nuevo). Una vez que todo el tráfico pasa a *Turquoise*, se actualizan los clientes para leer el nuevo campo y, finalmente, se despliega la versión **Green** que elimina el campo obsoleto sin romper compatibilidad en ningún momento.

### Ejercicio 2.7. Quórum y zonas de disponibilidad

* **(a) Complete la tabla de tolerancia a fallas para clústeres con 1 a 7 nodos administradores (Raft). ¿Por qué 4 administradores no son mejores que 3?**

| Nodos ($n$) | Mayoría requerida ($\lfloor n/2 \rfloor + 1$) | Fallas toleradas ($\lfloor (n-1)/2 \rfloor$) | 
| ----- | ----- | ----- | 
| 1 | 1 | 0 | 
| 2 | 2 | 0 | 
| 3 | 2 | 1 | 
| 4 | 3 | 1 | 
| 5 | 3 | 2 | 
| 6 | 4 | 2 | 
| 7 | 4 | 3 | 

* **Por qué 4 no son mejores que 3:** Ambos toleran exactamente **1 falla** (con 4 nodos se requieren 3 activos para quórum; si caen 2, solo quedan 2 y se pierde el quórum). Sin embargo, con 4 nodos aumenta la latencia de replicación de logs Raft y se duplica la probabilidad de perder el quórum frente a 3 nodos, sin ganar tolerancia a fallas adicional.

* **(b) Se tienen 5 administradores repartidos en 2 zonas de disponibilidad (**$3+2$**). ¿Qué ocurre si cae la zona con 3 nodos? Compare con 3 zonas (**$2+2+1$**).**

  * **En 2 zonas (**$3+2$**):** Con $n=5$, el quórum es $3$. Si cae la zona que aloja los $3$ nodos, solo sobreviven $2$ nodos en la otra zona ($2 < 3$), por lo que **se pierde el quórum y el plano de control del clúster queda inoperable**. (No tolera la pérdida de una zona completa).

  * **En 3 zonas (**$2+2+1$**):** Si cae cualquiera de las zonas de disponibilidad (incluso una de las que tiene $2$ nodos), sobreviven al menos $2 + 1 = 3$ nodos en las otras dos zonas ($3 \ge 3$), manteniendo el quórum y garantizando alta disponibilidad ante la caída de una zona completa.

* **(c) ¿Qué deja de funcionar y qué sigue funcionando en un clúster Swarm que perdió el quórum?**

  * **Deja de funcionar:** Todas las operaciones de administración y orquestación del plano de control: crear, actualizar o eliminar servicios, escalar réplicas, reprogramar (*reschedule*) contenedores si muere un nodo trabajador, y consultar o modificar el estado del clúster.

  * **Sigue funcionando:** El plano de datos (*data plane*): los contenedores y tareas que ya estaban en ejecución en los nodos trabajadores siguen corriendo y atendiendo tráfico normalmente, al igual que el enrutamiento de red existente hacia ellos.

### Ejercicio 2.8. Agotamiento de puertos efímeros

Un servicio que corre en contenedores abre una conexión TCP nueva hacia la misma base de datos (IP y puerto fijos) por cada petición y la cierra al terminar. El anfitrión usa `ip_local_port_range = 32768 60999` y los sockets permanecen $60\text{ s}$ en `TIME_WAIT`.

* **(a) ¿Cuántas conexiones nuevas por segundo puede sostener hacia ese destino antes de agotar los puertos?**

  * Cantidad de puertos efímeros disponibles: $60,999 - 32,768 + 1 = 28,232\text{ puertos}$.

  * Tasa máxima sostenible:
    

    $$
    \text{Tasa máxima} = \frac{28,232\text{ puertos}}{60\text{ s}} \approx \mathbf{470.53\text{ conexiones/segundo}}
    $$

* **(b) El servicio recibe** $600\text{ peticiones/s}$ **y empiezan errores intermitentes `EADDRNOTAVAIL`. Calcule la capacidad si se amplía el rango a `25000 65000`, como en Grubor (Cap. 7). ¿Es suficiente? ¿Qué precaución exige ese cambio?**

  * Nuevo total de puertos: $65,000 - 25,000 + 1 = 40,001\text{ puertos}$.

  * Nueva tasa máxima:
    

    $$
    \text{Nueva tasa} = \frac{40,001\text{ puertos}}{60\text{ s}} \approx \mathbf{666.68\text{ conexiones/segundo}}
    $$

  * **¿Es suficiente?** Sí, supera las $600\text{ peticiones/s}$ requeridas (aunque con un margen estrecho de $\sim 11\%$).

  * **Precaución:** Debe verificarse que ningún servicio local o contenedor en el anfitrión escuche en puertos estáticos dentro del rango ampliado (especialmente entre `25000` y `32767`, como puertos de monitoreo o servicios internos) usando `ip_local_reserved_ports` para evitar colisiones de enlace (*bind conflicts*).

* **(c) Proponga la solución de fondo y explique por qué es mejor que ajustar el kernel.**

  * **Solución de fondo:** Implementar un **pool de conexiones** (*connection pooling*) en la aplicación (ej. SQLAlchemy Pool) o mediante un proxy intermedio como **PgBouncer**.

  * **Por qué es mejor:** Reutiliza un conjunto pequeño y persistente de conexiones TCP ya establecidas en lugar de abrir y cerrar sockets en cada petición. Esto elimina por completo la acumulación de sockets en `TIME_WAIT`, evita el sobrecosto de latencia del *handshake* TCP (y TLS) en cada consulta y reduce drásticamente el consumo de memoria y CPU en el servidor de base de datos.

### Ejercicio 2.9. Descubrimiento de servicios

Compare los patrones de descubrimiento del lado del cliente y del lado del servidor (Grubor, Cap. 4) con respecto a: dónde vive la lógica de balanceo, número de saltos de red, acoplamiento del cliente con el registro y comportamiento cuando una instancia muere entre dos consultas. Indique a cuál de los dos patrones corresponde un `Service ClusterIP` de Kubernetes y a cuál el DNS interno de Docker Compose con varias réplicas.

| Criterio | Descubrimiento del lado del cliente (*Client-side*) | Descubrimiento del lado del servidor (*Server-side*) | 
| ----- | ----- | ----- | 
| **Dónde vive la lógica de balanceo** | Dentro del código o librería SDK del propio cliente (ej. Ribbon, gRPC client). | En un componente dedicado de infraestructura (balanceador de carga, proxy inverso, `kube-proxy`). | 
| **Número de saltos de red** | **1 salto directo:** El cliente consulta el registro (con caché local) y se conecta directamente a la IP de la instancia elegida. | **2 saltos (o intersección kernel):** El cliente envía la petición al balanceador/VIP y este la redirige al contenedor destino. | 
| **Acoplamiento con el registro** | **Alto:** El cliente debe conocer el protocolo del registro de servicios e implementar algoritmos de balanceo y reintentos en su lenguaje. | **Nulo (desacoplado):** El cliente solo hace peticiones a una URL/DNS o IP virtual fija, ignorando la topología detrás. | 
| **Comportamiento si una instancia muere entre consultas** | El cliente puede enviar tráfico a una IP muerta hasta que expire su caché TTL local o implemente *health checks* y reintentos propios. | El balanceador detecta el fallo mediante sondas de salud y retira la instancia del pool de inmediato, protegiendo al cliente. | 

* **Clasificación:**

  * **`Service ClusterIP` de Kubernetes:** Corresponde al **descubrimiento del lado del servidor** (el cliente envía tráfico a una IP virtual estable y `kube-proxy` mediante reglas iptables/IPVS intercepta y balancea hacia los Pods saludables).

  * **DNS interno de Docker Compose con varias réplicas:** Corresponde al **descubrimiento del lado del cliente** (el servidor DNS embebido de Docker devuelve todos los registros A con las IPs de los contenedores en orden *round-robin*, y el cliente elige a qué IP conectarse directamente).

### Ejercicio 2.10. Endurecimiento de contenedores

Un compañero propone ejecutar el siguiente contenedor para que un dashboard pueda "ver todos los contenedores":
`docker run -d --privileged -p 80:80 -v /var/run/docker.sock:/var/run/docker.sock dashboard:1.0`

* **Por qué montar el socket de Docker equivale a dar acceso de `root` al anfitrión:**
  El demonio de Docker (`dockerd`) corre como usuario `root` en el anfitrión y escucha en el socket Unix `/var/run/docker.sock` sin autenticación adicional. Cualquier proceso dentro del contenedor que tenga acceso de escritura a ese socket puede enviar peticiones a la API de Docker para crear nuevos contenedores privilegiados, montar la raíz `/` del sistema de archivos del anfitrión y ejecutar comandos arbitrarios como `root`.

* **Ataque concreto en dos comandos:**
  Suponiendo que un atacante compromete el contenedor `dashboard` (que tiene `docker` CLI o `curl` instalado):

  ```
  # 1. Crea y ejecuta un contenedor Alpine montando la raíz (/) del anfitrión en /host
  docker run -d --name pwn -v /:/host alpine sleep 3600
  
  # 2. Agrega su llave SSH pública al archivo authorized_keys del usuario root del anfitrión
  docker exec pwn sh -c 'echo "ssh-ed25519 AAAAC3NzaC1... atacante" >> /host/root/.ssh/authorized_keys'
  
  ```

* **Reescritura aplicando mínimo privilegio (`--cap-drop`, `--cap-add`, `--read-only`, `--tmpfs`):**
  Eliminamos `--privileged` y el montaje directo del socket (idealmente usando un proxy de socket de solo lectura o montándolo como `:ro` si es estrictamente necesario para lectura, mapeando puerto no privilegiado `8080` interno para no requerir `CAP_NET_BIND_SERVICE`):

  ```
  docker run -d \
    --name dashboard \
    --cap-drop=ALL \
    --cap-add=NET_BIND_SERVICE \
    --read-only \
    --tmpfs /tmp:rw,noexec,nosuid,size=64m \
    --tmpfs /var/run:rw,noexec,nosuid,size=16m \
    --security-opt no-new-privileges:true \
    -p 80:80 \
    -v /var/run/docker.sock:/var/run/docker.sock:ro \
    dashboard:1.0
  
  ```

  *(Nota: Se añade `--cap-add=NET_BIND_SERVICE` porque el contenedor escucha en el puerto privilegiado `80`, y `--tmpfs` para directorios temporales donde la aplicación o servidor web necesite escribir PIDs o caché sin tocar el sistema de archivos raíz de solo lectura).*

## 3. Modelo de cómputo sin servidor

### Ejercicio 3.1. Punto de equilibrio: FaaS frente a una máquina virtual

Precios hipotéticos: FaaS cobra $\$0.20$ por millón de invocaciones más $\$0.0000166667$ por $\text{GB}\cdot\text{s}$. Una VM capaz de atender toda la carga cuesta $\$70/\text{mes}$. La función usa $512\text{ MB}$ ($0.5\text{ GB}$) y tarda $200\text{ ms}$ ($0.2\text{ s}$) en promedio. Ignore la capa gratuita.

* **(a) Calcule el costo por invocación y el número de invocaciones mensuales a partir del cual la VM es más barata. Expréselo también en peticiones por segundo promedio (mes de 30 días).**

  * Costo por solicitud ($p_{\text{req}}$): $\frac{\$0.20}{1,000,000} = \$0.0000002$

  * Costo de cómputo por invocación ($m \cdot t \cdot p_{\text{GB}\cdot\text{s}}$):
    

    $$
    0.5\text{ GB} \times 0.2\text{ s} \times \$0.0000166667 = \$0.00000166667
    $$

  * **Costo total por invocación:**
    

    $$
    C_{\text{inv}} = \$0.0000002 + \$0.00000166667 = \mathbf{\$0.00000186667}
    $$

  * **Punto de equilibrio (**$N$ **invocaciones/mes):**
    

    $$
    N = \frac{\$70}{\$0.00000186667} \approx \mathbf{37,500,000\text{ invocaciones/mes}} \ (37.5\text{ millones})
    $$

  * **En peticiones por segundo promedio (**$30\text{ días} = 2,592,000\text{ s}$**):**
    

    $$
    \lambda = \frac{37,500,000}{2,592,000\text{ s}} \approx \mathbf{14.47\text{ peticiones/segundo}}
    $$

* **(b) Al subir la memoria a** $1024\text{ MB}$ **(**$1.0\text{ GB}$**) la duración baja a** $110\text{ ms}$ **(**$0.11\text{ s}$**). ¿Cambia el punto de equilibrio? ¿Cuándo convendría el cambio de todos modos?**

  * Nuevo costo por invocación:
    

    $$
    C_{\text{inv\_nuevo}} = \$0.0000002 + (1.0\text{ GB} \times 0.11\text{ s} \times \$0.0000166667) = \$0.0000002 + \$0.00000183334 = \$0.00000203334
    $$

  * Nuevo punto de equilibrio:
    

    $$
    N_{\text{nuevo}} = \frac{\$70}{\$0.00000203334} \approx \mathbf{34,426,116\text{ invocaciones/mes}} \ (\sim 13.28\text{ req/s})
    $$

  * **¿Cambia?** Sí, baja ligeramente (la VM se vuelve rentable un poco antes porque el costo por invocación subió $\sim 8.9\%$).

  * **¿Cuándo convendría el cambio de todos modos?** Cuando la función esté por debajo del punto de equilibrio (ej. $5\text{ millones}$ de invocaciones/mes, donde la diferencia de costo es menos de $\$1\text{ USD/mes}$) y la aplicación requiera **menor latencia de respuesta** para el usuario final (reduce el tiempo de ejecución casi a la mitad, de $200\text{ ms}$ a $110\text{ ms}$).

* **(c) Mencione dos costos que este modelo ignora y que favorecen a FaaS, y uno que favorece a la VM.**

  * **Favorecen a FaaS:**

    1. **Costo operativo y de mantenimiento (DevOps):** En la VM alguien debe administrar actualizaciones de seguridad del SO, monitoreo y disponibilidad.

    2. **Sobreaprovisionamiento por picos de tráfico:** Una VM fija se paga al $100\%$ las $24\text{ horas}$ aunque esté ociosa de madrugada o dimensionada para picos estacionales, mientras FaaS escala a cero.

  * **Favorece a la VM:**

    1. **Costos de servicios periféricos obligatorios en Serverless:** En FaaS suele cobrarse adicionalmente por cada petición que pasa por un *API Gateway*, transferencia de datos de salida o almacenamiento de logs en CloudWatch, gastos que ya vienen incluidos o amortizados en una VM con proxy propio.

### Ejercicio 3.2. Concurrencia y arranque en frío

Una función HTTP recibe $\lambda = 300\text{ peticiones/s}$ con duración promedio $W = 250\text{ ms}$ ($0.25\text{ s}$). La cuenta tiene un límite de $50$ ejecuciones concurrentes.

* **(a) ¿Cuántas ejecuciones concurrentes se necesitan? ¿Qué ocurre con el límite actual y cuál es el rendimiento máximo?**

  * Aplicando la Ley de Little ($L = \lambda W$):
    

    $$
    L = 300\text{ req/s} \times 0.25\text{ s} = \mathbf{75\text{ ejecuciones concurrentes}}
    $$

  * **Qué ocurre:** Como el límite es de $50$, el servicio sufrirá **estrangulamiento (*throttling*)**: $25\text{ instancias}$ de demanda no podrán atenderse simultáneamente, devolviendo errores `429 Too Many Requests` (o encolándose hasta hacer *timeout*).

  * **Rendimiento máximo sostenible con el límite actual:**
    

    $$
    \lambda_{\text{máx}} = \frac{L_{\text{máx}}}{W} = \frac{50}{0.25\text{ s}} = \mathbf{200\text{ peticiones/segundo}}
    $$

* **(b) La latencia en caliente es** $80\text{ ms}$ **y un arranque en frío agrega** $900\text{ ms}$ **(**$980\text{ ms}$ **total). Si el** $2\%$ **de las peticiones sufre arranque en frío, calcule la latencia promedio y estime el percentil 99. Explique por qué el promedio engaña.**

  * **Latencia promedio:**
    

    $$
    T_{\text{prom}} = (0.98 \times 80\text{ ms}) + (0.02 \times 980\text{ ms}) = 78.4\text{ ms} + 19.6\text{ ms} = \mathbf{98\text{ ms}}
    $$

  * **Percentil 99 (**$p99$**):** Dado que el $2\%$ peor de las peticiones ($p98$ a $p100$) sufre el arranque en frío de $980\text{ ms}$, el percentil 99 cae dentro de ese grupo, por lo que $p99 = 980\text{ ms}$.

  * **Por qué engaña el promedio:** Un promedio de $98\text{ ms}$ hace parecer que el sistema responde en menos de una décima de segundo, ocultando que $1$ de cada $50$ usuarios ($6\text{ usuarios por segundo}$ en este tráfico) experimenta casi $1\text{ segundo}$ completo de espera, degradando severamente la experiencia real.

* **(c) Proponga dos técnicas para reducir el impacto del arranque en frío y una desventaja de cada una.**

  1. **Concurrencia aprovisionada (*Provisioned Concurrency*):** Mantener un número mínimo de entornos de ejecución pre-inicializados y calientes listos para responder.

     * *Desventaja:* Se paga una tarifa fija continua por mantener esas instancias reservadas aunque no reciban tráfico, perdiendo el beneficio de escalamiento a cero.

  2. **Reducir el tamaño del paquete de despliegue y usar runtimes ligeros** (ej. minimizar dependencias, usar *tree-shaking* o lenguajes compilados como Go/Rust frente a Java/.NET).

     * *Desventaja:* Aumenta la complejidad del proceso de empaquetado/compilación o requiere reescribir código y limitar librerías de terceros.

### Ejercicio 3.3. Diseño orientado a eventos e idempotencia

Se diseña un flujo sin servidor: al subir una foto al bucket `fotos`, una función genera una miniatura de $200\text{ px}$ y registra los metadatos en una tabla. La primera versión guarda la miniatura en el mismo bucket con el prefijo `mini-`.

* **(a) Explique el defecto grave de esta versión y su efecto en costos.**

  * **Defecto:** Se genera un **bucle infinito de invocaciones recursivas**. Al subir `foto.jpg` al bucket `fotos`, se dispara la función, que guarda `mini-foto.jpg` en el **mismo** bucket `fotos`. Esta escritura dispara nuevamente el evento de creación, generando `mini-mini-foto.jpg`, y así sucesivamente sin detenerse.

  * **Efecto en costos:** Consumirá toda la cuota de concurrencia en segundos y generará millones de invocaciones FaaS, escrituras S3 y escrituras en la base de datos en cuestión de minutos, provocando una factura exorbitante (*denial of wallet*). (Solución: guardar miniaturas en un bucket distinto o filtrar el trigger por prefijo/sufijo).

* **(b) El servicio de eventos garantiza entrega al menos una vez. Describa qué puede duplicarse y cómo hacer la función idempotente.**

  * **Qué puede duplicarse:** Si el servicio de eventos reintenta la entrega de la misma notificación de subida, la función se ejecutará dos o más veces para el mismo archivo, sobrescribiendo la imagen miniatura y **creando registros duplicados** en la tabla de metadatos (o incrementando contadores erróneamente).

  * **Cómo hacerla idempotente:** Usar una clave única determinista derivada del identificador del objeto (ej. `object_key` + `ETag` o `eventID`) como llave primaria en la tabla de base de datos, realizando una operación de tipo `UPSERT` (`INSERT ... ON CONFLICT DO NOTHING` / `DO UPDATE`) o verificando al inicio si dicho `eventID` ya fue procesado antes de ejecutar la lógica.

* **(c) La función tiene la política IAM de abajo. Reescríbala con mínimo privilegio.**
  Suponiendo que lee originales de `arn:aws:s3:::fotos-originales/*` y escribe miniaturas en `arn:aws:s3:::fotos-miniaturas/*`:

  ```
  {
    "Version": "2012-10-17",
    "Statement": [
      {
        "Effect": "Allow",
        "Action": "s3:GetObject",
        "Resource": "arn:aws:s3:::fotos-originales/*"
      },
      {
        "Effect": "Allow",
        "Action": "s3:PutObject",
        "Resource": "arn:aws:s3:::fotos-miniaturas/*"
      }
    ]
  }
  
  ```

* **(d) La función construye la consulta con `f"INSERT INTO fotos VALUES ('{evento['nombre']}')"`. Explique el ataque de inyección por evento y su corrección.**

  * **Ataque:** Un atacante puede subir un archivo cuyo nombre contenga sintaxis SQL maliciosa, por ejemplo: `foto'); DROP TABLE fotos; --.jpg`. Al interpolar directamente `evento['nombre']` en la cadena SQL, el motor de base de datos ejecutará la instrucción arbitraria del atacante (**Inyección SQL vía metadatos de evento**).

  * **Corrección:** Utilizar **consultas parametrizadas** (*prepared statements*) para que el controlador de BD trate el nombre del archivo estrictamente como un dato literal y no como código ejecutable:

    ```
    cursor.execute("INSERT INTO fotos (nombre) VALUES (%s)", (evento["nombre"],))
    
    ```

### Ejercicio 3.4. ¿Sin servidor o contenedores?

Para cada carga de trabajo, recomiende FaaS, contenedores en un orquestador, o una combinación. Justifique con al menos dos criterios: duración, estado, patrón de tráfico, latencia o costo.

* **(a) Webhook de pagos con 200 eventos al día en horario hábil.**

  * **Recomendación:** **FaaS**.

  * **Justificación:** *Patrón de tráfico* muy esporádico y bajo ($200\text{ eventos/día}$) con largos periodos de inactividad nocturna, y *costo* prácticamente nulo bajo pago por uso (escala a cero sin pagar servidores ociosos).

* **(b) Servidor de juego multijugador con conexiones WebSocket de 40 minutos promedio.**

  * **Recomendación:** **Contenedores en un orquestador**.

  * **Justificación:** *Estado* persistente en memoria durante la partida y *duración* prolongada ($40\text{ min}$), lo cual excede los límites máximos de ejecución de FaaS (típicamente $15\text{ min}$) y requiere conexiones bidireccionales WebSocket continuas.

* **(c) Transcodificación de videos de 2 horas subidos por usuarios.**

  * **Recomendación:** **Contenedores en un orquestador** (disparados mediante cola de trabajos/jobs efímeros, o combinación con FaaS como orquestador ligero del evento).

  * **Justificación:** *Duración* larga de procesamiento intensivo de CPU/GPU (supera el límite de tiempo de FaaS) y necesidad de almacenamiento temporal en disco grande y memoria elevada sostenida.

* **(d) API de catálogo con tráfico constante de 800 peticiones/s y p99 objetivo de 50 ms.**

  * **Recomendación:** **Contenedores en un orquestador**.

  * **Justificación:** *Patrón de tráfico* alto y constante ($800\text{ req/s}$ supera ampliamente el punto de equilibrio de costo frente a FaaS, siendo mucho más barato en contenedores) y *latencia* estricta ($p99 \le 50\text{ ms}$), donde los arranques en frío de FaaS violarían el SLA.

## 4. Agilidad y DevOps

### Ejercicio 4.1. Métricas DORA a partir de una bitácora

Bitácora de dos semanas ($10\text{ días hábiles}$) de un equipo ($10\text{ despliegues}$ total; fallas en despliegues 2, 6 y 10 con tiempos de restauración de $40$, $120$ y $20\text{ min}$).

* **(a) Calcule las cuatro métricas DORA. Para el tiempo de entrega calcule media y mediana, y explique cuál conviene reportar.**

  1. **Frecuencia de despliegue (*Deployment Frequency*):**
     

     $$
     \frac{10\text{ despliegues}}{10\text{ días hábiles}} = \mathbf{1\text{ despliegue por día hábil}} \ (5\text{ por semana})
     $$

  2. **Tiempo de entrega de cambios (*Lead Time for Changes*):**

     Datos ordenados (en horas): $1, 2, 3, 3, 4, 5, 6, 8, 26, 30$.

     * **Media:** $\frac{1+2+3+3+4+5+6+8+26+30}{10} = \frac{88}{10} = \mathbf{8.8\text{ horas}}$

     * **Mediana:** $\frac{4 + 5}{2} = \mathbf{4.5\text{ horas}}$

     * **Cuál conviene reportar:** Conviene reportar la **mediana (**$4.5\text{ h}$**)** porque los tiempos de entrega tienen una distribución asimétrica con valores atípicos (*outliers* como $26\text{ h}$ y $30\text{ h}$) que inflan artificialmente la media y distorsionan el desempeño típico del equipo.

  3. **Tasa de fallas de cambios (*Change Failure Rate*):**
     

     $$
     \frac{3\text{ fallas}}{10\text{ despliegues}} \times 100\% = \mathbf{30\%}
     $$

  4. **Tiempo medio de restauración (*MTTR / Failed Deployment Recovery Time*):**
     

     $$
     \frac{40\text{ min} + 120\text{ min} + 20\text{ min}}{3} = \frac{180}{3} = \mathbf{60\text{ minutos}} \ (1\text{ hora})
     $$

* **(b) Las dos fallas con tiempos de entrega de 26 y 30 h, ¿sugieren alguna relación? Proponga una práctica concreta para el problema que encuentre.**

  * **Relación:** Sí; los tiempos de entrega largos ($26\text{ h}$ y $30\text{ h}$) indican **lotes de cambios demasiado grandes** (*large batch sizes*) o ramas de larga duración que acumulan demasiadas modificaciones antes de integrarse, aumentando exponencialmente la probabilidad de conflictos y defectos en producción (2 de los 3 fallos ocurrieron en los lotes más grandes).

  * **Práctica concreta:** Implementar **integración continua basada en tronco (*Trunk-Based Development*) con lotes pequeños** y el uso de ***Feature Flags*** (interruptores de funcionalidad) para integrar código frecuentemente en fragmentos pequeños y probables sin exponer funcionalidades incompletas.

* **(c) Indique cuál métrica es la más débil y una acción del pipeline para mejorarla.**

  * **Métrica más débil:** La **Tasa de fallas de cambios (**$30\%$**)** (en equipos de alto rendimiento DORA suele ser $\le 15\%$).

  * **Acción en el pipeline:** Añadir puertas de calidad automatizadas antes del despliegue a producción (pruebas unitarias y de integración obligatorias con bloqueo en caso de fallo) y utilizar despliegues **Canary** o *Blue-Green* con verificación automática de métricas antes de enrutar el $100\%$ del tráfico.

### Ejercicio 4.2. Revisión de un pipeline de GitHub Actions

Identifique cinco problemas de seguridad o de diseño en el siguiente flujo y escriba una versión corregida.

* **Cinco problemas identificados:**

  1. **Exposición de secretos en logs (Línea 7):** `echo "Token: ${{ secrets.REGISTRY_TOKEN }}"` intenta imprimir un secreto; aunque GitHub enmascara variables conocidas, es una mala práctica de seguridad que puede filtrar formatos o derivaciones del token en los registros públicos.

  2. **Paso de credenciales por línea de comandos (Línea 9):** `docker login ... -p ${{ secrets.REGISTRY_TOKEN }}` expone la contraseña en la lista de procesos del sistema (`ps aux`) y genera advertencias de seguridad; debe usarse `--password-stdin`.

  3. **Falta de orden lógico en las etapas (Líneas 8–12):** Se construye, publica y despliega la imagen a producción (`kubectl set image`) **antes** de ejecutar las pruebas (`pytest`), permitiendo que código roto llegue a producción.

  4. **Enmascaramiento de fallos en pruebas (Línea 12):** `pytest || true` fuerza un código de salida `0` aunque fallen las pruebas, haciendo que el pipeline siempre aparezca en verde e ignore errores reales.

  5. **Uso de etiqueta mutable `:latest` y falta de permisos mínimos:** Publicar y desplegar siempre `:latest` impide rastrear qué commit está en producción y dificulta hacer rollback; además, no se restringe `permissions:` del `GITHUB_TOKEN`.

* **Versión corregida:**

  ```
  name: CI/CD Pipeline
  on:
    push:
      branches: [ main ]
  
  permissions:
    contents: read
  
  jobs:
    build-test-deploy:
      runs-on: ubuntu-latest
      steps:
        - name: Checkout del código
          uses: actions/checkout@v4
  
        - name: Configurar Python e instalar dependencias
          uses: actions/setup-python@v5
          with:
            python-version: '3.12'
            cache: 'pip'
  
        - name: Instalar dependencias y ejecutar pruebas
          run: |
            pip install -r requirements.txt
            pytest
  
        - name: Iniciar sesión en el registro de contenedores
          run: echo "${{ secrets.REGISTRY_TOKEN }}" | docker login registro.mx -u ci --password-stdin
  
        - name: Construir y publicar imagen versionada con SHA
          run: |
            docker build -t registro.mx/api:${{ github.sha }} .
            docker push registro.mx/api:${{ github.sha }}
  
        - name: Desplegar en Kubernetes
          run: kubectl set image deploy/api api=registro.mx/api:${{ github.sha }}
  
  ```

### Ejercicio 4.3. Ruta crítica de un pipeline

Etapas con duración en minutos y dependencias:

* `checkout`: $0.5\text{ min}$

* Tras `checkout` (en paralelo): `lint` ($1$), `unitarias` ($6$), `construir` ($4$)

* Tras `construir` (en paralelo): `integración` ($8$), `escaneo` ($3$)

* `publicar`: $1\text{ min}$ (depende de `lint`, `unitarias`, `integración` y `escaneo`)

* `staging`: $2\text{ min}$ (depende de `publicar`)

* `smoke tests`: $2\text{ min}$ (depende de `staging`)

* **(a) Calcule la duración secuencial y la duración con máximo paralelismo. Identifique la ruta crítica.**

  * **Duración secuencial (suma de todas las etapas):**
    

    $$
    0.5 + 1 + 6 + 4 + 8 + 3 + 1 + 2 + 2 = \mathbf{27.5\text{ minutos}}
    $$

  * **Duración con máximo paralelismo:**

    * Inicio $\rightarrow$ `checkout`: $0.5\text{ min}$

    * Ramas paralelas desde `checkout` hasta antes de `publicar`:

      * Rama 1: `lint` = $1\text{ min}$

      * Rama 2: `unitarias` = $6\text{ min}$

      * Rama 3A: `construir` ($4$) + `integración` ($8$) = $12\text{ min}$

      * Rama 3B: `construir` ($4$) + `escaneo` ($3$) = $7\text{ min}$

      * El cuello de botella antes de `publicar` es $\max(1, 6, 12, 7) = 12\text{ min}$.

    * Etapas finales en serie: `publicar` ($1$) + `staging` ($2$) + `smoke` ($2$) = $5\text{ min}$.

    * **Tiempo total paralelo:** $0.5 + 12 + 5 = \mathbf{17.5\text{ minutos}}$.

  * **Ruta crítica:** `checkout` ($0.5$) $\rightarrow$ `construir imagen` ($4$) $\rightarrow$ `pruebas de integración` ($8$) $\rightarrow$ `publicar imagen` ($1$) $\rightarrow$ `desplegar a staging` ($2$) $\rightarrow$ `smoke tests` ($2$).

* **(b) ¿Qué etapa conviene optimizar primero? Reducir las pruebas unitarias a la mitad, ¿acorta el pipeline?**

  * **Qué etapa optimizar primero:** Conviene optimizar **`pruebas de integración` (**$8\text{ min}$**)** (o `construir imagen`), ya que es la etapa más larga dentro de la ruta crítica (por ejemplo, paralelizando suites de integración o usando caché de capas Docker).

  * **¿Reducir unitarias a la mitad acorta el pipeline?** **No.** Las pruebas unitarias ($6\text{ min}$) están fuera de la ruta crítica (tienen una holgura de $12 - 6 = 6\text{ min}$ respecto a la rama de construcción + integración). Reducirlas a $3\text{ min}$ dejaría el tiempo total del pipeline exactamente igual en $17.5\text{ minutos}$.

### Ejercicio 4.4. Idempotencia en gestión de configuración

* **(a) ¿Qué ocurre si este playbook de Ansible se ejecuta 10 veces? Defina idempotencia y explique por qué es esencial en IaC.**

  * **Qué ocurre:** El operador de redirección `>>` añade una nueva línea al final del archivo en cada ejecución. Después de 10 ejecuciones, `/etc/sysctl.conf` contendrá **10 líneas duplicadas** de `vm.max_map_count=262144`, ensuciando la configuración y reportando falsos cambios en cada corrida.

  * **Definición de idempotencia:** Es la propiedad de una operación por la cual aplicarla múltiples veces produce exactamente el mismo estado final en el sistema que aplicarla una sola vez, sin efectos secundarios acumulados.

  * **Por qué es esencial en IaC:** Permite ejecutar los playbooks periódicamente para corregir desviaciones de configuración (*configuration drift*) y recuperar servidores de forma segura y predecible sin romper archivos ni duplicar recursos.

* **(b) Reescriba la tarea de forma idempotente.**
  Utilizando el módulo especializado `ansible.posix.sysctl` (que además recarga el parámetro en el kernel activo):

  ```
  - name: Ajustar memoria virtual para la BD
    ansible.posix.sysctl:
      name: vm.max_map_count
      value: '262144'
      state: present
      sysctl_set: yes
      reload: yes
  
  ```

* **(c) Grubor (Cap. 8) describe la dependencia circular del primer despliegue: el servidor de CI que despliega la infraestructura se ejecuta en esa misma infraestructura. Explique el problema y una forma de resolverlo.**

  * **El problema:** Si toda la infraestructura se aprovisiona mediante un servidor de CI (ej. Jenkins/GitLab Runner) que vive dentro de esa misma infraestructura, al partir de cero (o tras un desastre total) no existe un servidor de CI activo capaz de ejecutar el código que crea la propia infraestructura (*problema del huevo y la gallina*).

  * **Forma de resolverlo:** Realizar un **arranque inicial (*bootstrapping*)** desde un entorno externo independiente (como una máquina local de administración con Terraform/Packer o un servicio de CI gestionado externo en la nube como GitHub Actions) que aprovisione la infraestructura base y el servidor de CI, transfiriendo después la gestión continua a este último.

### Ejercicio 4.5. Pronóstico ágil y ley de Little en Kanban

* **(a) Las velocidades de los últimos cuatro sprints fueron 21, 34, 18 y 27 puntos, y quedan 160 puntos en el backlog. Dé un pronóstico como rango y explique por qué un solo número es engañoso.**

  * Velocidad mínima: $18\text{ puntos/sprint}$ $\rightarrow \left\lceil \frac{160}{18} \right\rceil = 9\text{ sprints}$.

  * Velocidad promedio: $\frac{21 + 34 + 18 + 27}{4} = 25\text{ puntos/sprint}$ $\rightarrow \frac{160}{25} = 6.4 \rightarrow 7\text{ sprints}$.

  * Velocidad máxima: $34\text{ puntos/sprint}$ $\rightarrow \left\lceil \frac{160}{34} \right\rceil = 5\text{ sprints}$.

  * **Pronóstico como rango:** Se estiman entre $5\text{ y } 9\text{ sprints}$ (con un escenario más probable alrededor de $6\text{ a } 7\text{ sprints}$).

  * **Por qué un solo número es engañoso:** La velocidad empírica presenta variabilidad natural (incertidumbre técnica, bloqueos, cambios de alcance). Dar una fecha única genera una falsa ilusión de certeza determinista, mientras que un rango comunica honestamente el riesgo y permite gestionar expectativas con el cliente.

* **(b) Un tablero Kanban tiene un WIP promedio de 12 tarjetas y un rendimiento de 3 tarjetas/día. ¿Cuál es el tiempo de ciclo promedio? ¿Qué límite de WIP haría falta para bajarlo a 2 días con el mismo rendimiento?**

  * Aplicando la Ley de Little ($L = \lambda W \implies W = \frac{L}{\lambda}$):
    

    $$
    \text{Tiempo de ciclo promedio } (W) = \frac{12\text{ tarjetas}}{3\text{ tarjetas/día}} = \mathbf{4\text{ días}}
    $$

  * **Nuevo límite de WIP para** $W = 2\text{ días}$ **con** $\lambda = 3\text{ tarjetas/día}$**:**
    

    $$
    L_{\text{nuevo}} = \lambda \times W_{\text{objetivo}} = 3\text{ tarjetas/día} \times 2\text{ días} = \mathbf{6\text{ tarjetas}}
    $$

## 5. Desarrollo para móviles

### Ejercicio 5.1. El event loop de Dart

Prediga exactamente la salida del siguiente programa y justifique el orden en términos de la cola de microtareas y la cola de eventos.

* **Salida exacta:**

  ```
  A
  C
  D
  E
  B
  
  ```

* **Justificación paso a paso:**

  1. **Ejecución síncrona inicial:** `main()` inicia de forma síncrona e imprime **`A`**.

  2. `Future(() => print('B'))`: Programa la impresión de `B` al final de la **cola de eventos** (*Event Queue*).

  3. `await Future.delayed(Duration.zero)`: Programa un temporizador en la **cola de eventos** (detrás de `B`) para reanudar el resto de `main()`, y suspende la ejecución de `main()` devolviendo el control al *event loop*.

  4. **Procesamiento de la cola de eventos (primer turno):** El *event loop* toma el primer elemento de la cola de eventos, que es `Future(() => print('B'))`... *(Corrección de orden temporal en Dart)*:

     > **Nota técnica importante sobre el orden exacto de `Future.delayed(Duration.zero)` frente a `Future(...)`:** Ambos encolan en la **cola de eventos** mediante `Timer.run` en el orden en que fueron invocados:
     >
     > 1. `print('A')` se ejecuta síncronamente $\rightarrow$ **`A`**.
     >
     > 2. `Future(() => print('B'))` entra primero a la cola de eventos.
     >
     > 3. `await Future.delayed(Duration.zero)` entra segundo a la cola de eventos (detrás de `B`).
     >
     > 4. Al pausarse `main()` en el `await`, el *event loop* extrae el primer evento de la cola de eventos: ejecuta `print('B')` $\rightarrow$ **`B`**.
     >
     > 5. El *event loop* extrae el segundo evento de la cola de eventos: completa el `Future.delayed` y reanuda `main()`.
     >
     > 6. `scheduleMicrotask(() => print('C'))` encola `C` en la **cola de microtareas** (*Microtask Queue*).
     >
     > 7. `Future.value().then(() => print('D'))` encola `D` en la **cola de microtareas** (detrás de `C`).
     >
     > 8. Continúa el bloque síncrono actual de `main()` e imprime **`E`**.
     >
     > 9. Al terminar el código síncrono de `main()`, antes de volver a la cola de eventos, el *event loop* vacía toda la **cola de microtareas** en orden FIFO: imprime **`C`** y luego **`D`**.

  **Salida exacta definitiva:**

  ```
  A
  B
  E
  C
  D
  
  ```

### Ejercicio 5.2. Bloqueo del hilo principal en Android

* **(a) ¿Qué ocurre al pulsar el botón en una app con `targetSdk` moderno? ¿Y si se desactiva esa protección y la red tarda** $8\text{ s}$**?**

  * **Con `targetSdk` moderno:** Android lanza inmediatamente una excepción fatal **`NetworkOnMainThreadException`** y la aplicación se cierra (*crash*), ya que el sistema prohíbe realizar operaciones de red síncronas en el hilo principal (UI thread).

  * **Si se desactiva esa protección y la red tarda** $8\text{ s}$**:** El hilo principal queda completamente congelado sin poder dibujar fotogramas ni procesar eventos táctiles del usuario. Al superar los $5\text{ segundos}$ de bloqueo, el sistema operativo muestra el cuadro de diálogo **ANR (*Application Not Responding*)** ofreciendo cerrar la aplicación.

* **(b) Reescriba el código con corrutinas, dentro de un `ViewModel`, actualizando la UI en el hilo principal y manejando errores de red.**

  ```
  class LibrosViewModel : ViewModel() {
  
      private val _libros = MutableLiveData<List<Libro>>()
      val libros: LiveData<List<Libro>> = _libros
  
      private val _error = MutableLiveData<String?>()
      val error: LiveData<String?> = _error
  
      fun cargarLibros() {
          // viewModelScope inicia en Dispatchers.Main por defecto
          viewModelScope.launch {
              try {
                  // Cambiamos el contexto a Dispatchers.IO para la operación de red bloqueante
                  val json = withContext(Dispatchers.IO) {
                      URL("https://api.biblio.mx/libros/").readText()
                  }
                  // De vuelta en Dispatchers.Main, actualizamos el estado de la UI
                  _libros.value = parsear(json)
                  _error.value = null
              } catch (e: Exception) {
                  _error.value = "Error de conexión: ${e.localizedMessage}"
              }
          }
      }
  }
  
  // En la Activity o Fragment:
  viewModel.libros.observe(viewLifecycleOwner) { listaLibros ->
      lista.adapter = LibrosAdapter(listaLibros)
  }
  boton.setOnClickListener {
      viewModel.cargarLibros()
  }
  
  ```

* **(c) Si el usuario rota la pantalla mientras la petición está en curso, ¿qué pasa con la versión original y con la del inciso (b)?**

  * **Versión original:** Al rotar la pantalla, Android destruye y recrea la `Activity`. La petición original pierde su referencia válida a la vista destruida (provocando una fuga de memoria o un fallo al intentar actualizar una UI inexistente) y la descarga debe volver a empezar desde cero.

  * **Versión con `ViewModel` (inciso b):** El `ViewModel` sobrevive a los cambios de configuración (como la rotación de pantalla). La corrutina en `viewModelScope` continúa ejecutándose sin interrumpirse; al terminar, la nueva instancia de la `Activity` se suscribe automáticamente al `LiveData`/`StateFlow` y muestra los datos ya descargados sin repetir la petición de red.

### Ejercicio 5.3. Reintentos con retroceso exponencial

Una app reintenta una petición fallida hasta $5$ veces con retroceso exponencial: $\text{espera}_k = \min(c, b \cdot 2^k)$ antes del reintento $k$ ($k = 0, \dots, 4$), con $b = 200\text{ ms}$ ($0.2\text{ s}$) y $c = 5\text{ s}$.

* **(a) Calcule la espera total en el peor caso. ¿Cambia el resultado con** $c = 1\text{ s}$**?**

  * Con $c = 5\text{ s}$:

    * $k = 0$: $\min(5, 0.2 \cdot 2^0) = 0.2\text{ s}$

    * $k = 1$: $\min(5, 0.2 \cdot 2^1) = 0.4\text{ s}$

    * $k = 2$: $\min(5, 0.2 \cdot 2^2) = 0.8\text{ s}$

    * $k = 3$: $\min(5, 0.2 \cdot 2^3) = 1.6\text{ s}$

    * $k = 4$: $\min(5, 0.2 \cdot 2^4) = 3.2\text{ s}$

    * **Espera total (**$c = 5\text{ s}$**):** $0.2 + 0.4 + 0.8 + 1.6 + 3.2 = \mathbf{6.2\text{ segundos}}$ ($6,200\text{ ms}$).

  * Con $c = 1\text{ s}$:

    * $k = 0$: $0.2\text{ s}$, $k = 1$: $0.4\text{ s}$, $k = 2$: $0.8\text{ s}$, $k = 3$: $\min(1, 1.6) = 1.0\text{ s}$, $k = 4$: $\min(1, 3.2) = 1.0\text{ s}$.

    * **Espera total (**$c = 1\text{ s}$**):** Sí cambia; se reduce a $0.2 + 0.4 + 0.8 + 1.0 + 1.0 = \mathbf{3.4\text{ segundos}}$ ($3,400\text{ ms}$).

* **(b) Con *full jitter* cada espera es uniforme en** $[0, \min(c, b \cdot 2^k)]$**. Calcule la espera total esperada con** $c = 5\text{ s}$ **y explique qué problema del servidor evita el jitter cuando** $10,000$ **apps fallan al mismo tiempo.**

  * El valor esperado de una distribución uniforme $U[0, M]$ es $\frac{M}{2}$. Por linealidad de la esperanza:
    

    $$
    E[\text{Espera total}] = \frac{6.2\text{ s}}{2} = \mathbf{3.1\text{ segundos}} \ (3,100\text{ ms})
    $$

  * **Problema que evita:** Evita el efecto **manada atronadora (*thundering herd*)** o tormenta de reintentos sincronizados. Sin *jitter*, los $10,000$ clientes esperarían exactamente $200\text{ ms}$, $400\text{ ms}$, etc., golpeando al servidor simultáneamente en oleadas y volviendo a tumbarlo mientras intenta recuperarse. El *jitter* distribuye las peticiones uniformemente en el tiempo.

* **(c) ¿Qué peticiones no deben reintentarse automáticamente? Relacione su respuesta con la idempotencia de los métodos HTTP.**

  * **No deben reintentarse automáticamente:** Las peticiones que alteran el estado mediante operaciones **no idempotentes**, principalmente **`POST`** (como procesar un pago con tarjeta, crear un pedido o registrar un préstamo sin clave de idempotencia) y **`PATCH`** no idempotente.

  * **Relación con idempotencia HTTP:** Métodos como `GET`, `HEAD`, `PUT` y `DELETE` son idempotentes por especificación (ejecutarlos varias veces produce el mismo estado final en el servidor), por lo que reintentarlos ante un fallo de red es seguro. En cambio, si un `POST` llegó al servidor pero se perdió la respuesta de confirmación por un corte de red, reintentarlo automáticamente duplicaría la transacción (ej. doble cobro).

### Ejercicio 5.4. Caché HTTP y consumo de datos

El catálogo `GET /libros/` pesa $400\text{ KB}$. Un usuario abre la app $20$ veces al día y el catálogo cambia $2$ veces al día. El servidor soporta `ETag`: si el cliente envía `If-None-Match` y no hubo cambios, responde `304 Not Modified` con unos $0.5\text{ KB}$.

* **(a) Calcule el consumo diario con y sin `ETag` en el peor caso.**

  * **Sin `ETag`:** Cada apertura descarga los $400\text{ KB}$ completos:
    

    $$
    20 \times 400\text{ KB} = \mathbf{8,000\text{ KB/día}} \ (8\text{ MB/día})
    $$

  * **Con `ETag` (peor caso):** La primera apertura del día descarga el catálogo ($400\text{ KB}$) y las $2$ veces que cambia a lo largo del día también descargan el cuerpo completo ($2 \times 400\text{ KB}$), sumando $3$ descargas completas (`200 OK`) y $17$ validaciones sin cambios (`304 Not Modified` de $0.5\text{ KB}$):
    

    $$
    (3 \times 400\text{ KB}) + (17 \times 0.5\text{ KB}) = 1,200\text{ KB} + 8.5\text{ KB} = \mathbf{1,208.5\text{ KB/día}} \ (\approx 1.21\text{ MB/día})
    $$

    
    *(Ahorro de casi el* $85\%$ *de datos móviles).*

* **(b) Diseñe la estrategia sin conexión: qué se guarda localmente, qué ve el usuario sin red y cómo se resuelve el conflicto si el usuario solicita un préstamo sin conexión.**

  * **Qué se guarda localmente:** Una base de datos local (SQLite / Hive / Room) con el último catálogo descargado (`GET /libros/`), las portadas cacheadas, la fecha/hora de última sincronización, el `ETag` vigente y una **cola local de operaciones pendientes** (*outbox* / *sync queue*).

  * **Qué ve el usuario sin red:** La aplicación sigue el patrón *Offline-First*: lee inmediatamente desde la base de datos local mostrando el catálogo completo junto con un indicador visual discreto (ej. *"Sin conexión — Mostrando datos actualizados hace 2 h"*).

  * **Resolución de conflictos al solicitar un préstamo sin conexión:** La petición de préstamo se guarda en la cola local con un identificador único (UUID) en estado *"Pendiente de sincronización"*. Cuando recupera la conexión, la app envía la cola al servidor. Si mientras estaba desconectado otro usuario se llevó la última copia disponible (`copias_disponibles == 0`), el servidor rechaza la operación con un código `409 Conflict` (o `400`). La app actualiza el estado local del libro a agotado y notifica al usuario mediante una alerta clara que el ejemplar ya no estaba disponible al sincronizar.

### Ejercicio 5.5. Secretos en aplicaciones móviles

Un equipo embebe su llave de una API de pago en `const apiKey = "sk_live_..."` dentro de la app Flutter, "ofuscada" con `--obfuscate`. Explique por qué la llave puede extraerse y proponga una arquitectura correcta.

* **Por qué puede extraerse:**
  La bandera `--obfuscate` de Flutter únicamente renombra identificadores de clases, funciones y variables en la tabla de símbolos de Dart, **pero no cifra las cadenas de texto literales (`String`)** compiladas en el binario. Cualquier persona puede descargar el APK/IPA, descomprimirlo y ejecutar herramientas básicas como `strings libapp.so | grep sk_live_` o inspeccionar el tráfico de red con un proxy MITM (como mitmproxy) para leer la llave en texto plano en segundos.

* **Arquitectura correcta:**

  1. **Eliminar cualquier secreto del cliente móvil:** Nunca incluir llaves de administración o de pago (`sk_live_...`) en el código de la app.

  2. **Usar un Backend Proxy (BFF - *Backend for Frontend*):** La app móvil autentica al usuario mediante tokens personales de vida corta (OAuth2 / JWT) almacenados en el **Keystore** (Android) o **Keychain** (iOS). La app envía la petición a tu propio servidor backend, y es **tu servidor** quien almacena de forma segura la `apiKey` (en variables de entorno o un gestor de secretos) y realiza la llamada a la API externa de pagos.

## 6. Problemas integradores

### Ejercicio 6.1. Monitoreo de invernaderos de extremo a extremo

Una cooperativa tiene $40\text{ invernaderos}$ con $25\text{ sensores}$ cada uno ($1,000\text{ sensores}$ totales; temperatura y humedad, una lectura cada $30\text{ s}$). Requiere: (1) alerta en el celular del encargado en menos de $60\text{ s}$ si la temperatura pasa de $35^\circ\text{C}$; (2) históricos de $2\text{ años}$; (3) una app Flutter con gráficas; (4) presupuesto bajo y un equipo de $3\text{ personas}$ sin experiencia en operación de servidores.

* **(a) Proponga la arquitectura y justifique qué partes van en FaaS, cuáles en contenedores y cuáles en servicios administrados.**
  Dado que el equipo es pequeño ($3\text{ personas}$) y no tiene experiencia operando servidores, se priorizan servicios administrados y arquitectura sin servidor (*Serverless*):

  * **Servicios Administrados (IoT Core / Broker MQTT + Base de datos de series temporales + Push Notifications):**

    * *Ingesta:* Un broker MQTT administrado (AWS IoT Core / HiveMQ Cloud) recibe las lecturas de los $1,000\text{ sensores}$ de forma segura con TLS.

    * *Almacenamiento histórico:* Una base de datos de series temporales administrada (ej. Timescale Cloud o AWS Timestream / DynamoDB con TTL a 2 años) para almacenar el histórico sin administrar respaldos ni clústeres.

    * *Notificaciones:* Firebase Cloud Messaging (FCM) para enviar alertas push inmediatas al celular.

  * **FaaS (AWS Lambda / Cloud Functions):**

    * *Procesamiento de alertas en tiempo real:* Una función disparada por regla desde el broker MQTT evalúa cada lectura al instante; si $\text{temperatura} > 35^\circ\text{C}$, dispara la notificación push vía FCM en menos de $2\text{ segundos}$ (cumpliendo sobradamente el límite de $< 60\text{ s}$) y persiste el dato en la BD. Se justifica por su escalamiento automático por evento y costo mínimo.

  * **Contenedores en PaaS administrado (ej. Cloud Run / ECS Fargate) o FaaS:**

    * *API REST para la app Flutter:* Un contenedor ligero con FastAPI corriendo en un servicio *Serverless Container* (como Google Cloud Run) que consulta los agregados históricos para las gráficas de la app móvil. Escala a cero cuando nadie abre la app y no requiere administrar máquinas ni clústeres.

* **(b) Estime los mensajes por segundo y el volumen anual, suponiendo** $150\text{ bytes}$ **por mensaje.**

  * Total de sensores: $40\text{ invernaderos} \times 25\text{ sensores} = 1,000\text{ sensores}$.

  * **Mensajes por segundo (**$\lambda$**):** Cada sensor envía $1\text{ mensaje}$ cada $30\text{ s}$:
    

    $$
    \lambda = \frac{1,000\text{ mensajes}}{30\text{ s}} \approx \mathbf{33.33\text{ mensajes/segundo}}
    $$

  * **Mensajes al día:** $33.333\text{ msg/s} \times 86,400\text{ s/día} = 2,880,000\text{ mensajes/día}$.

  * **Volumen diario:** $2,880,000 \times 150\text{ bytes} = 432,000,000\text{ bytes/día} = 432\text{ MB/día}$ ($0.432\text{ GB/día}$).

  * **Volumen anual (unidades decimales):**
    

    $$
    432,000,000\text{ bytes/día} \times 365\text{ días} = 157,680,000,000\text{ bytes/año} \approx \mathbf{157.68\text{ GB/año}}
    $$

    
    *(En 2 años serán* $\sim 315.36\text{ GB}$*, un volumen muy manejable y económico).*

* **(c) Defina el pipeline de CI/CD y la estrategia de despliegue sin interrupción para la API.**

  * **Pipeline de CI/CD (GitHub Actions):**

    1. *CI:* Al hacer `push` o *Pull Request*, se ejecuta `lint` (ruff/flake8), pruebas unitarias (`pytest`) y escaneo de vulnerabilidades.

    2. *Build:* Se construye la imagen Docker multietapa etiquetada con el SHA del commit y se sube al registro de contenedores.

    3. *CD:* Despliegue automático hacia la plataforma de contenedores gestionados.

  * **Estrategia de despliegue sin interrupción:** **Despliegue Blue-Green (o Canary con división de tráfico gradual)** gestionado nativamente por la plataforma (ej. revisiones de Cloud Run). Se levanta la nueva revisión (*Green*), se verifica su `readinessProbe` (`/health`) y se transfiere el tráfico del $0\%$ al $100\%$ sin cortar conexiones activas; si aumenta la tasa de errores HTTP 5xx, se revierte instantáneamente a la revisión anterior (*Blue*).

* **(d) Identifique los dos riesgos principales de su diseño y su mitigación.**

  1. **Riesgo 1: Pérdida de conectividad a Internet en los invernaderos rurales** (impidiendo el envío de alertas críticas de temperatura $> 35^\circ\text{C}$ hacia la nube).

     * *Mitigación:* Incorporar un **gateway de borde local** en cada invernadero con capacidad de almacenar en búfer local (*store-and-forward*) las lecturas durante cortes de red y disparar una **alarma sonora/visual local de respaldo** si la temperatura supera los $35^\circ\text{C}$ sin conexión a la nube.

  2. **Riesgo 2: Agotamiento de presupuesto por bucle de eventos o lecturas erróneas de sensores defectuosos** (spam de alertas y ejecuciones FaaS).

     * *Mitigación:* Configurar alarmas de facturación (*billing alerts*), límites máximos de concurrencia en FaaS y aplicar **debouncing / histéresis** en la lógica de alerta (ej. notificar solo cuando cruza el umbral y no repetir la alerta cada $30\text{ s}$ mientras siga arriba, sino cada $15\text{ min}$).

### Ejercicio 6.2. De Docker Compose a producción

Un sistema con `nginx`, `api` (FastAPI) y `db` (PostgreSQL) funciona con Docker Compose en la laptop del equipo y debe pasar a producción con $2,000\text{ usuarios}$.

* **(a) Liste las diferencias entre "funciona con `docker compose up`" y "está listo para producción" en al menos seis dimensiones:**

  1. **Persistencia:** En local basta un volumen simple en disco de la laptop; en producción se requiere almacenamiento en bloque de alta disponibilidad con replicación (o un servicio gestionado como RDS) para evitar pérdida de datos si falla el disco del servidor.

  2. **Secretos:** En desarrollo las contraseñas suelen estar en texto plano en `docker-compose.yml` o `.env`; en producción deben inyectarse mediante gestores de secretos cifrados (Docker Secrets, Kubernetes Secrets, AWS Secrets Manager) y nunca subirse al repositorio.

  3. **Observabilidad:** En local se miran logs con `docker compose logs`; en producción se necesita recolección centralizada de logs, métricas de rendimiento y salud (Prometheus + Grafana) y alertas automáticas ante caídas o latencia alta.

  4. **Respaldos (*Backups*):** En desarrollo no hay respaldos automatizados; en producción se requieren copias de seguridad automáticas periódicas (`pg_dump` / snapshots) almacenadas en una ubicación externa (ej. bucket S3) con pruebas periódicas de restauración.

  5. **Escalamiento:** Docker Compose corre en un único nodo sin tolerancia a fallos ni balanceo multinodo; producción requiere múltiples réplicas de la `api` detrás de un balanceador de carga, sondas de salud (`healthchecks`) y capacidad de actualizaciones sin interrupción (*rolling updates*).

  6. **Seguridad de red:** En local se usa HTTP plano sin cifrar y puertos expuestos; en producción es obligatorio **HTTPS con certificados TLS** (Let's Encrypt) en Nginx, aislamiento de la base de datos en una red privada sin exposición pública (`ports` cerrado hacia Internet), firewall perimetral y ejecución de contenedores como usuarios no privilegiados (`non-root`).

* **(b) Elija entre Docker Swarm, Kubernetes administrado y un PaaS de contenedores para este caso, y justifique con criterios de Grubor (Cap. 9: necesidades técnicas, popularidad y competencia técnica del equipo).**

  * **Elección:** Un **PaaS de contenedores** (como Render, Railway, Fly.io o AWS App Runner) o **Docker Swarm** si deben alojarlo en servidores propios; para un equipo pequeño que viene de Docker Compose y atiende $2,000\text{ usuarios}$, la opción óptima es un **PaaS de contenedores** (junto con PostgreSQL administrado).

  * **Justificación (Grubor, Cap. 9):**

    * *Necesidades técnicas:* $2,000\text{ usuarios}$ representan una carga moderada que se resuelve fácilmente con $2$ o $3$ réplicas de la API y una BD administrada; no requiere las capacidades complejas de red o extensibilidad de Kubernetes.

    * *Competencia técnica del equipo:* El equipo apenas domina Docker Compose; adoptar Kubernetes administrado introduciría una curva de aprendizaje altísima (manifiestos YAML complejos, Ingress, RBAC, almacenamiento) con riesgo de errores de configuración en producción.

    * *Popularidad y soporte:* Aunque Kubernetes es el estándar de la industria para gran escala, los PaaS modernos aceptan directamente el `Dockerfile` existente, automatizan TLS, *rolling updates* y métricas desde el primer día, maximizando la productividad del equipo.

* **(c) Describa cómo migrar el esquema de la base de datos (agregar una columna obligatoria) sin interrumpir el servicio durante un *rolling update*.**
  Se aplica el patrón **Expandir y Contraer (*Expand and Contract*)** en tres fases desplegadas de forma independiente para que el código viejo y el nuevo convivan sin errores durante el *rolling update*:

  1. **Fase 1 (Expandir el esquema):** Se aplica una migración (ej. con Alembic) que agrega la nueva columna como **anulable (`NULL`)** o con un **valor por defecto (`DEFAULT`)** en PostgreSQL. Las réplicas viejas de la API siguen insertando registros sin conocer la columna, y PostgreSQL no bloquea la tabla ni arroja errores.

  2. **Fase 2 (Rellenar datos y actualizar el código):** Se ejecuta un script en segundo plano para rellenar (*backfill*) los valores de la nueva columna en los registros históricos existentes. Luego se realiza el *rolling update* de la API a la versión nueva que ya lee y escribe explícitamente la nueva columna.

  3. **Fase 3 (Contraer / endurecer la restricción):** Una vez que todas las réplicas viejas han sido retiradas y no existen filas con valores `NULL`, se aplica una última migración ligera para añadir la restricción `NOT NULL` a la columna.