# Google Classroom

Tareas y fechas de entrega de los alumnos desde Google Classroom.

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **Google Classroom** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

La integración lee Google Classroom como **alumno** mediante la API oficial, con sus propias credenciales OAuth (acceso en la nube, requiere internet).

1. En la [consola de Google Cloud](https://console.cloud.google.com/), cree un proyecto y active la **API de Google Classroom**.
2. Cree un **ID de cliente OAuth** y anote el ID y el secreto de cliente.
3. Obtenga un **token de actualización** para la cuenta de Google del alumno con los ámbitos `https://www.googleapis.com/auth/classroom.courses.readonly` y `https://www.googleapis.com/auth/classroom.coursework.me.readonly` (por ejemplo con el OAuth 2.0 Playground y su propio cliente).
4. Pegue los tres valores en la pestaña **Configuración**. **Probar la conexión** los comprueba.

Ajustes opcionales: la ventana «próximas» (48 horas por defecto) y el intervalo de actualización (15 minutos por defecto). Gladys guarda los secretos y nunca se escriben en los registros.

## Uso

Cree el dispositivo **Google Classroom** desde el descubrimiento de la integración. Tiene tres contadores con historial: tareas pendientes, próximas a vencer y vencidas. Las tareas ya entregadas se ignoran; una tarea sin hora vence al final de su día (UTC).

## Escenas y paneles

**Disparadores**: _Nueva tarea_ (un profesor la publicó) y _Tarea próxima a vencer_ (una tarea pendiente entra en la ventana), cada uno emitido una vez por tarea, con filtro de curso opcional y curso, título y fecha límite como variables. La primera sincronización solo registra las tareas existentes.

**Acción**: _Actualizar las tareas_ lee Google Classroom ahora y devuelve los contadores (`pending`, `due_soon`, `overdue`).

**Widget**: _Tareas_ muestra los tres contadores, las próximas tareas y un botón para actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-google-classroom/issues).
