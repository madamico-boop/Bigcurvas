require('dotenv').config();

const express = require('express');
const path = require('path');
const pool = require('./config/db');

const session = require('express-session');
const bcrypt = require('bcryptjs');

const app = express();

const PORT =
    Number(process.env.PORT) ||
    3000;


if (
    !process.env.SESSION_SECRET ||
    process.env.SESSION_SECRET.length < 32
) {

    throw new Error(
        'SESSION_SECRET debe existir y tener al menos 32 caracteres'
    );

}


app.disable(
    'x-powered-by'
);


if (
    process.env.NODE_ENV ===
    'production'
) {

    app.set(
        'trust proxy',
        1
    );

}


// Fotos de productos: llegan como JSON con la imagen en base64,
// así que esta ruta acepta un poco más (las demás siguen en 100kb)
app.use(
    '/api/productos/:id/imagen',
    express.json({
        limit: '3mb'
    })
);

// Permite recibir datos JSON desde el frontend
app.use(
    express.json({
        limit: '100kb'
    })
);

app.use(session({

    name: 'bigcurvas.sid',

    secret: process.env.SESSION_SECRET,

    resave: false,

    saveUninitialized: false,

    cookie: {

        httpOnly: true,

        sameSite: 'lax',

        secure:
            process.env.NODE_ENV ===
            'production',

        maxAge:
            8 * 60 * 60 * 1000

    }

}));


// Permite usar los archivos del frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// =====================================
// AUTENTICACIÓN Y ROLES
// =====================================

async function obtenerUsuarioSesion(req) {

    if (
        !req.session.usuario ||
        !req.session.usuario.id_usuario
    ) {

        return null;

    }

    const resultado =
        await pool.query(`
            SELECT
                id_usuario,
                nombre,
                correo,
                rol,
                activo
            FROM usuarios
            WHERE id_usuario = $1
            LIMIT 1
        `, [
            req.session.usuario.id_usuario
        ]);

    if (
        resultado.rows.length === 0 ||
        !resultado.rows[0].activo
    ) {

        return null;

    }

    const usuario =
        resultado.rows[0];

    req.session.usuario = {
        id_usuario:
            usuario.id_usuario,
        nombre:
            usuario.nombre,
        correo:
            usuario.correo,
        rol:
            usuario.rol
    };

    return usuario;

}


function responderSesionInvalida(
    req,
    res,
    mensaje = 'Debe iniciar sesión'
) {

    req.session.destroy(() => {

        res.clearCookie(
            'bigcurvas.sid'
        );

        res.status(401).json({
            mensaje
        });

    });

}


async function requiereAutenticacion(
    req,
    res,
    next
) {

    try {

        const usuario =
            await obtenerUsuarioSesion(
                req
            );

        if (!usuario) {

            return responderSesionInvalida(
                req,
                res
            );

        }

        next();

    } catch (error) {

        console.error(
            'Error al validar sesión:',
            error
        );

        res.status(500).json({
            mensaje:
                'Error al validar la sesión'
        });

    }

}


async function requiereAdmin(
    req,
    res,
    next
) {

    try {

        const usuario =
            await obtenerUsuarioSesion(
                req
            );

        if (!usuario) {

            return responderSesionInvalida(
                req,
                res
            );

        }

        if (
            usuario.rol !==
            'administrador'
        ) {

            return res.status(403).json({
                mensaje:
                    'No tiene permisos para realizar esta acción'
            });

        }

        next();

    } catch (error) {

        console.error(
            'Error al validar permisos:',
            error
        );

        res.status(500).json({
            mensaje:
                'Error al validar los permisos'
        });

    }

}


// =====================================
// VALIDACIONES REUTILIZABLES
// =====================================

// Id numérico positivo (ej: /api/productos/5)
function esIdValido(valor) {

    const numero = Number(valor);

    return Number.isInteger(numero) && numero > 0;

}


// Texto limpio o null si viene vacío
function textoOpcional(valor) {

    return typeof valor === 'string' && valor.trim()
        ? valor.trim()
        : null;

}


function correoValido(correo) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);

}


// Precio: número entero (pesos chilenos) entre 0 y 100.000.000
function convertirPrecio(valor) {

    if (valor === '' || valor === null || valor === undefined) {
        return NaN;
    }

    const numero = Number(valor);

    return Number.isInteger(numero) &&
        numero >= 0 &&
        numero <= 100000000
        ? numero
        : NaN;

}


// Métodos de pago aceptados (mismos valores que el CHECK de la tabla ventas)
const METODOS_PAGO = ['Efectivo', 'Transferencia', 'Tarjeta'];


// RUT chileno: revisa el dígito verificador y lo devuelve
// con formato 12.345.678-5. Devuelve null si no es válido.
function normalizarRut(rut) {

    const limpio = String(rut)
        .replace(/[^0-9kK]/g, '')
        .toUpperCase();

    if (!/^\d{7,8}[0-9K]$/.test(limpio)) {
        return null;
    }

    const cuerpo = limpio.slice(0, -1);
    const digito = limpio.slice(-1);

    let suma = 0;
    let multiplicador = 2;

    for (let i = cuerpo.length - 1; i >= 0; i--) {

        suma += Number(cuerpo[i]) * multiplicador;

        multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;

    }

    const resto = 11 - (suma % 11);

    const esperado =
        resto === 11 ? '0'
        : resto === 10 ? 'K'
        : String(resto);

    if (digito !== esperado) {
        return null;
    }

    return cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '-' + digito;

}


// Revisa los datos de un cliente. Devuelve { error } o { datos }
function validarDatosCliente(body) {

    const nombre = textoOpcional(body.nombre);

    if (!nombre || nombre.length < 2) {
        return { error: 'Ingresa un nombre válido (mínimo 2 caracteres)' };
    }

    if (nombre.length > 100) {
        return { error: 'El nombre no puede superar los 100 caracteres' };
    }

    let rut = textoOpcional(body.rut);

    if (rut) {

        rut = normalizarRut(rut);

        if (!rut) {
            return { error: 'El RUT ingresado no es válido' };
        }

    }

    const correo = textoOpcional(body.correo);

    if (correo && !correoValido(correo)) {
        return { error: 'El correo ingresado no es válido' };
    }

    const telefono = textoOpcional(body.telefono);

    if (telefono && !/^\+?[\d\s-]{8,15}$/.test(telefono)) {
        return { error: 'El teléfono ingresado no es válido' };
    }

    return {
        datos: {
            nombre,
            rut,
            correo: correo ? correo.toLowerCase() : null,
            telefono,
            direccion: textoOpcional(body.direccion),
            comuna: textoOpcional(body.comuna)
        }
    };

}


// Revisa los datos de un producto. Devuelve { error } o { datos }
function validarDatosProducto(body) {

    const nombre = textoOpcional(body.nombre);

    if (!nombre) {
        return { error: 'El nombre del producto es obligatorio' };
    }

    if (nombre.length > 100) {
        return { error: 'El nombre no puede superar los 100 caracteres' };
    }

    if (!esIdValido(body.id_categoria)) {
        return { error: 'Selecciona una categoría válida' };
    }

    const precio = convertirPrecio(body.precio);

    if (Number.isNaN(precio)) {
        return { error: 'El precio debe ser un número entero entre 0 y 100.000.000' };
    }

    return {
        datos: {
            nombre,
            descripcion: textoOpcional(body.descripcion),
            id_categoria: Number(body.id_categoria),
            precio
        }
    };

}

// =====================================
// REGISTRO DE MOVIMIENTOS DE STOCK
// Se llama dentro de la misma transacción que cambia el stock,
// así el registro y el cambio se guardan juntos (o ninguno).
// =====================================

async function registrarMovimientoStock(client, movimiento) {

    // Si el stock no cambió no hay nada que registrar
    if (movimiento.stock_anterior === movimiento.stock_nuevo) {
        return;
    }

    await client.query(`
        INSERT INTO movimientos_stock (
            id_variante,
            id_sucursal,
            tipo,
            stock_anterior,
            stock_nuevo,
            motivo,
            id_usuario,
            id_venta
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
        movimiento.id_variante,
        movimiento.id_sucursal,
        movimiento.tipo,
        movimiento.stock_anterior,
        movimiento.stock_nuevo,
        movimiento.motivo || null,
        movimiento.id_usuario || null,
        movimiento.id_venta || null
    ]);

}


// Página principal
app.get('/', (req, res) => {

    res.sendFile(
        path.join(__dirname, '../frontend/index.html')
    );

});

// =====================================
// LÍMITE DE INTENTOS DE LOGIN
// 5 intentos fallidos por correo (o 20 desde un
// mismo equipo) bloquean el ingreso por 15 minutos.
// Se guarda en memoria: al reiniciar el servidor se limpia.
// =====================================

const intentosLogin = new Map();

const MAX_INTENTOS_CORREO = 5;
const MAX_INTENTOS_IP = 20;
const VENTANA_INTENTOS_MS = 15 * 60 * 1000;
const DURACION_BLOQUEO_MS = 15 * 60 * 1000;


// Devuelve cuántos milisegundos de bloqueo le quedan (0 = sin bloqueo)
function tiempoBloqueoRestante(clave) {

    const registro = intentosLogin.get(clave);

    if (!registro || !registro.bloqueadoHasta) {
        return 0;
    }

    const restante = registro.bloqueadoHasta - Date.now();

    if (restante <= 0) {
        intentosLogin.delete(clave);
        return 0;
    }

    return restante;

}


// Suma un intento fallido y devuelve cuántos quedan antes del bloqueo
function registrarIntentoFallido(clave, maximo) {

    const ahora = Date.now();

    let registro = intentosLogin.get(clave);

    if (!registro || ahora - registro.primerIntento > VENTANA_INTENTOS_MS) {

        registro = {
            cantidad: 0,
            primerIntento: ahora,
            bloqueadoHasta: null
        };

    }

    registro.cantidad++;

    if (registro.cantidad >= maximo) {
        registro.bloqueadoHasta = ahora + DURACION_BLOQUEO_MS;
    }

    intentosLogin.set(clave, registro);

    return Math.max(maximo - registro.cantidad, 0);

}


function mensajeBloqueo(milisegundos) {

    const minutos = Math.ceil(milisegundos / 60000);

    return 'Demasiados intentos fallidos. Intenta de nuevo en ' +
        minutos +
        (minutos === 1 ? ' minuto.' : ' minutos.');

}


// Limpieza cada 10 minutos para que la memoria no crezca
setInterval(() => {

    const ahora = Date.now();

    for (const [clave, registro] of intentosLogin) {

        const vencido =
            registro.bloqueadoHasta
                ? registro.bloqueadoHasta <= ahora
                : ahora - registro.primerIntento > VENTANA_INTENTOS_MS;

        if (vencido) {
            intentosLogin.delete(clave);
        }

    }

}, 10 * 60 * 1000).unref();


app.post('/api/auth/login', async (req, res) => {

    const {
        correo,
        password
    } = req.body;


    if (
        typeof correo !== 'string' ||
        typeof password !== 'string' ||
        !correo.trim() ||
        !password
    ) {

        return res.status(400).json({
            mensaje:
                'Correo y contraseña son obligatorios'
        });

    }


    const claveCorreo =
        'correo:' + correo.trim().toLowerCase();

    const claveIp =
        'ip:' + req.ip;


    // ¿Está bloqueado este correo o este equipo?
    const bloqueo =
        Math.max(
            tiempoBloqueoRestante(claveCorreo),
            tiempoBloqueoRestante(claveIp)
        );

    if (bloqueo > 0) {

        return res.status(429).json({
            mensaje:
                mensajeBloqueo(bloqueo)
        });

    }


    // Respuesta para correo o contraseña incorrectos
    const responderCredencialesInvalidas = () => {

        const restantes =
            registrarIntentoFallido(
                claveCorreo,
                MAX_INTENTOS_CORREO
            );

        registrarIntentoFallido(
            claveIp,
            MAX_INTENTOS_IP
        );

        const bloqueoNuevo =
            Math.max(
                tiempoBloqueoRestante(claveCorreo),
                tiempoBloqueoRestante(claveIp)
            );

        if (bloqueoNuevo > 0) {

            return res.status(429).json({
                mensaje:
                    mensajeBloqueo(bloqueoNuevo)
            });

        }

        // Se avisa solo cuando quedan pocos intentos
        const aviso =
            restantes <= 2
                ? ' Te ' +
                  (restantes === 1 ? 'queda 1 intento.' : 'quedan ' + restantes + ' intentos.')
                : '';

        return res.status(401).json({
            mensaje:
                'Correo o contraseña incorrectos.' + aviso
        });

    };


    try {

        const resultado =
            await pool.query(`
                SELECT
                    id_usuario,
                    nombre,
                    correo,
                    password_hash,
                    rol,
                    activo

                FROM usuarios

                WHERE
                    LOWER(correo) =
                    LOWER($1)

                LIMIT 1
            `, [
                correo.trim()
            ]);


        if (
            resultado.rows.length === 0
        ) {

            return responderCredencialesInvalidas();

        }


        const usuario =
            resultado.rows[0];


        const passwordCorrecta =
            await bcrypt.compare(
                password,
                usuario.password_hash
            );


        if (!passwordCorrecta) {

            return responderCredencialesInvalidas();

        }


        // Se revisa después de la contraseña para no revelar
        // a un desconocido qué cuentas existen
        if (!usuario.activo) {

            return res.status(403).json({
                mensaje:
                    'El usuario se encuentra desactivado'
            });

        }


        // Ingreso correcto: se borran los intentos fallidos
        intentosLogin.delete(claveCorreo);
        intentosLogin.delete(claveIp);


        req.session.regenerate(error => {

            if (error) {

                console.error(error);

                return res.status(500).json({
                    mensaje:
                        'Error al iniciar sesión'
                });

            }


            req.session.usuario = {

                id_usuario:
                    usuario.id_usuario,

                nombre:
                    usuario.nombre,

                correo:
                    usuario.correo,

                rol:
                    usuario.rol

            };


            req.session.save(error => {

                if (error) {

                    console.error(error);

                    return res.status(500).json({
                        mensaje:
                            'Error al iniciar sesión'
                    });

                }


                res.json({

                    mensaje:
                        'Sesión iniciada correctamente',

                    usuario:
                        req.session.usuario

                });

            });

        });


    } catch (error) {

        console.error(
            'Error en login:',
            error
        );


        res.status(500).json({
            mensaje:
                'Error al iniciar sesión'
        });

    }

});

app.get('/api/auth/me', async (req, res) => {

    try {

        const usuario =
            await obtenerUsuarioSesion(
                req
            );

        if (!usuario) {

            return responderSesionInvalida(
                req,
                res,
                'Sesión no válida o usuario desactivado'
            );

        }

        res.json({

            autenticado: true,

            usuario:
                req.session.usuario

        });

    } catch (error) {

        console.error(
            'Error al comprobar sesión:',
            error
        );

        res.status(500).json({
            mensaje:
                'Error al comprobar la sesión'
        });

    }

});

app.post('/api/auth/logout', (req, res) => {

    req.session.destroy(error => {

        if (error) {

            console.error(error);

            return res.status(500).json({
                mensaje:
                    'Error al cerrar sesión'
            });

        }


        res.clearCookie(
            'bigcurvas.sid'
        );


        res.json({
            mensaje:
                'Sesión cerrada correctamente'
        });

    });

});


// =====================================
// ADMINISTRACIÓN DE USUARIOS
// SOLO ADMINISTRADOR
// =====================================

app.get('/api/usuarios', requiereAdmin, async (req, res) => {

    try {

        const resultado = await pool.query(`
            SELECT
                id_usuario,
                nombre,
                correo,
                rol,
                activo
            FROM usuarios
            ORDER BY nombre, correo
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(
            'Error al obtener usuarios:',
            error
        );

        res.status(500).json({
            mensaje:
                'Error al obtener usuarios'
        });

    }

});


app.post('/api/usuarios', requiereAdmin, async (req, res) => {

    const {
        nombre,
        correo,
        password,
        rol
    } = req.body;

    const nombreLimpio =
        typeof nombre === 'string'
            ? nombre.trim()
            : '';

    const correoLimpio =
        typeof correo === 'string'
            ? correo.trim().toLowerCase()
            : '';

    if (!nombreLimpio || !correoLimpio || !password || !rol) {

        return res.status(400).json({
            mensaje:
                'Nombre, correo, contraseña y rol son obligatorios'
        });

    }

    if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/
            .test(correoLimpio)
    ) {

        return res.status(400).json({
            mensaje:
                'El correo ingresado no es válido'
        });

    }

    if (
        ![
            'administrador',
            'vendedora'
        ].includes(rol)
    ) {

        return res.status(400).json({
            mensaje:
                'El rol seleccionado no es válido'
        });

    }

    if (
        typeof password !== 'string' ||
        password.length < 8
    ) {

        return res.status(400).json({
            mensaje:
                'La contraseña debe tener al menos 8 caracteres'
        });

    }

    try {

        const passwordHash =
            await bcrypt.hash(
                password,
                10
            );

        const resultado =
            await pool.query(`
                INSERT INTO usuarios (
                    nombre,
                    correo,
                    password_hash,
                    rol,
                    activo
                )
                VALUES ($1, $2, $3, $4, TRUE)
                RETURNING
                    id_usuario,
                    nombre,
                    correo,
                    rol,
                    activo
            `, [
                nombreLimpio,
                correoLimpio,
                passwordHash,
                rol
            ]);

        res.status(201).json({
            mensaje:
                'Usuario creado correctamente',
            usuario:
                resultado.rows[0]
        });

    } catch (error) {

        console.error(
            'Error al crear usuario:',
            error
        );

        if (error.code === '23505') {

            return res.status(400).json({
                mensaje:
                    'El correo ingresado ya está registrado'
            });

        }

        res.status(500).json({
            mensaje:
                'Error al crear usuario'
        });

    }

});


app.put('/api/usuarios/:id', requiereAdmin, async (req, res) => {

    const idUsuario =
        Number(req.params.id);

    const {
        nombre,
        correo,
        rol
    } = req.body;

    const nombreLimpio =
        typeof nombre === 'string'
            ? nombre.trim()
            : '';

    const correoLimpio =
        typeof correo === 'string'
            ? correo.trim().toLowerCase()
            : '';

    if (
        !Number.isInteger(idUsuario) ||
        idUsuario <= 0
    ) {

        return res.status(400).json({
            mensaje:
                'Usuario no válido'
        });

    }

    if (!nombreLimpio || !correoLimpio || !rol) {

        return res.status(400).json({
            mensaje:
                'Nombre, correo y rol son obligatorios'
        });

    }

    if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/
            .test(correoLimpio)
    ) {

        return res.status(400).json({
            mensaje:
                'El correo ingresado no es válido'
        });

    }

    if (
        ![
            'administrador',
            'vendedora'
        ].includes(rol)
    ) {

        return res.status(400).json({
            mensaje:
                'El rol seleccionado no es válido'
        });

    }

    if (
        idUsuario ===
        req.session.usuario.id_usuario &&
        rol !== 'administrador'
    ) {

        return res.status(400).json({
            mensaje:
                'No puede quitarse a sí mismo el rol de administrador'
        });

    }

    try {

        const actual =
            await pool.query(`
                SELECT
                    id_usuario,
                    rol,
                    activo
                FROM usuarios
                WHERE id_usuario = $1
            `, [
                idUsuario
            ]);

        if (
            actual.rows.length === 0
        ) {

            return res.status(404).json({
                mensaje:
                    'Usuario no encontrado'
            });

        }

        const usuarioActualizado =
            actual.rows[0];

        if (
            usuarioActualizado.rol === 'administrador' &&
            usuarioActualizado.activo &&
            rol !== 'administrador'
        ) {

            const adminsActivos =
                await pool.query(`
                    SELECT COUNT(*)::int AS cantidad
                    FROM usuarios
                    WHERE
                        rol = 'administrador'
                        AND activo = TRUE
                `);

            if (
                adminsActivos.rows[0].cantidad <= 1
            ) {

                return res.status(400).json({
                    mensaje:
                        'Debe existir al menos un administrador activo'
                });

            }

        }

        const resultado =
            await pool.query(`
                UPDATE usuarios
                SET
                    nombre = $1,
                    correo = $2,
                    rol = $3
                WHERE id_usuario = $4
                RETURNING
                    id_usuario,
                    nombre,
                    correo,
                    rol,
                    activo
            `, [
                nombreLimpio,
                correoLimpio,
                rol,
                idUsuario
            ]);

        if (
            idUsuario ===
            req.session.usuario.id_usuario
        ) {

            req.session.usuario.nombre =
                resultado.rows[0].nombre;

            req.session.usuario.correo =
                resultado.rows[0].correo;

            req.session.usuario.rol =
                resultado.rows[0].rol;

        }

        res.json({
            mensaje:
                'Usuario actualizado correctamente',
            usuario:
                resultado.rows[0]
        });

    } catch (error) {

        console.error(
            'Error al actualizar usuario:',
            error
        );

        if (error.code === '23505') {

            return res.status(400).json({
                mensaje:
                    'El correo ingresado ya está registrado'
            });

        }

        res.status(500).json({
            mensaje:
                'Error al actualizar usuario'
        });

    }

});


app.patch('/api/usuarios/:id/estado', requiereAdmin, async (req, res) => {

    const idUsuario =
        Number(req.params.id);

    const { activo } =
        req.body;

    if (
        !Number.isInteger(idUsuario) ||
        idUsuario <= 0 ||
        typeof activo !== 'boolean'
    ) {

        return res.status(400).json({
            mensaje:
                'Datos de usuario no válidos'
        });

    }

    if (
        idUsuario ===
        req.session.usuario.id_usuario &&
        !activo
    ) {

        return res.status(400).json({
            mensaje:
                'No puede desactivar su propia cuenta'
        });

    }

    try {

        const actual =
            await pool.query(`
                SELECT
                    id_usuario,
                    nombre,
                    rol,
                    activo
                FROM usuarios
                WHERE id_usuario = $1
            `, [
                idUsuario
            ]);

        if (
            actual.rows.length === 0
        ) {

            return res.status(404).json({
                mensaje:
                    'Usuario no encontrado'
            });

        }

        const usuario =
            actual.rows[0];

        if (
            usuario.rol === 'administrador' &&
            usuario.activo &&
            !activo
        ) {

            const adminsActivos =
                await pool.query(`
                    SELECT COUNT(*)::int AS cantidad
                    FROM usuarios
                    WHERE
                        rol = 'administrador'
                        AND activo = TRUE
                `);

            if (
                adminsActivos.rows[0].cantidad <= 1
            ) {

                return res.status(400).json({
                    mensaje:
                        'Debe existir al menos un administrador activo'
                });

            }

        }

        const resultado =
            await pool.query(`
                UPDATE usuarios
                SET activo = $1
                WHERE id_usuario = $2
                RETURNING
                    id_usuario,
                    nombre,
                    correo,
                    rol,
                    activo
            `, [
                activo,
                idUsuario
            ]);

        res.json({
            mensaje:
                activo
                    ? 'Usuario reactivado correctamente'
                    : 'Usuario desactivado correctamente',
            usuario:
                resultado.rows[0]
        });

    } catch (error) {

        console.error(
            'Error al cambiar estado del usuario:',
            error
        );

        res.status(500).json({
            mensaje:
                'Error al cambiar el estado del usuario'
        });

    }

});


app.patch('/api/usuarios/:id/password', requiereAdmin, async (req, res) => {

    const idUsuario =
        Number(req.params.id);

    const { password } =
        req.body;

    if (
        !Number.isInteger(idUsuario) ||
        idUsuario <= 0
    ) {

        return res.status(400).json({
            mensaje:
                'Usuario no válido'
        });

    }

    if (
        typeof password !== 'string' ||
        password.length < 8
    ) {

        return res.status(400).json({
            mensaje:
                'La contraseña debe tener al menos 8 caracteres'
        });

    }

    try {

        const passwordHash =
            await bcrypt.hash(
                password,
                10
            );

        const resultado =
            await pool.query(`
                UPDATE usuarios
                SET password_hash = $1
                WHERE id_usuario = $2
                RETURNING id_usuario
            `, [
                passwordHash,
                idUsuario
            ]);

        if (
            resultado.rows.length === 0
        ) {

            return res.status(404).json({
                mensaje:
                    'Usuario no encontrado'
            });

        }

        res.json({
            mensaje:
                'Contraseña actualizada correctamente'
        });

    } catch (error) {

        console.error(
            'Error al cambiar contraseña:',
            error
        );

        res.status(500).json({
            mensaje:
                'Error al cambiar la contraseña'
        });

    }

});


// Ruta para obtener el inventario
app.get('/api/inventario', requiereAutenticacion, async (req, res) => {

    try {

        const resultado = await pool.query(`
            SELECT
                i.id_inventario,
                p.id_producto,
                p.nombre AS producto,
                ${SQL_VERSION_IMAGEN} AS imagen_version,
                v.color,
                v.talla,
                s.nombre AS sucursal,
                i.stock_actual,
                i.stock_minimo
            FROM inventario i
            JOIN variantes v
                ON i.id_variante = v.id_variante
            JOIN productos p
                ON v.id_producto = p.id_producto
            JOIN sucursales s
                ON i.id_sucursal = s.id_sucursal
            ORDER BY p.nombre, v.color, v.talla, s.nombre
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener el inventario'
        });

    }

});


// Ruta para registrar una venta
app.post('/api/ventas', requiereAutenticacion, async (req, res) => {

    const {
        id_cliente,
        canal,
        estado_pago,
        metodo_pago,
        observaciones,
        items
    } = req.body;


    // ============================
    // VALIDACIONES INICIALES
    // ============================

    if (
        !Array.isArray(items) ||
        items.length === 0
    ) {

        return res.status(400).json({
            mensaje:
                'La venta debe contener productos'
        });

    }


    const canalVenta =
        typeof canal === 'string' &&
            canal.trim()
            ? canal.trim()
            : 'Local';


    if (
        ![
            'Local',
            'Online'
        ].includes(canalVenta)
    ) {

        return res.status(400).json({
            mensaje:
                'El canal de venta no es válido'
        });

    }


    const estadoPago =
        typeof estado_pago === 'string' &&
            estado_pago.trim()
            ? estado_pago.trim()
            : 'Pagado';


    if (
        ![
            'Pagado',
            'Pendiente'
        ].includes(estadoPago)
    ) {

        return res.status(400).json({
            mensaje:
                'El estado de pago no es válido'
        });

    }


    // Método de pago: obligatorio si la venta se paga ahora.
    // Las pendientes lo registran al marcarse como pagadas.
    const metodoPago =
        estadoPago === 'Pagado'
            ? (typeof metodo_pago === 'string' ? metodo_pago.trim() : '')
            : null;

    if (
        estadoPago === 'Pagado' &&
        !METODOS_PAGO.includes(metodoPago)
    ) {

        return res.status(400).json({
            mensaje:
                'Elige el método de pago: Efectivo, Transferencia o Tarjeta'
        });

    }


    const notaVenta =
        typeof observaciones === 'string' && observaciones.trim()
            ? observaciones.trim()
            : null;

    if (notaVenta && notaVenta.length > 300) {

        return res.status(400).json({
            mensaje:
                'La nota no puede superar los 300 caracteres'
        });

    }


    // Agrupar productos repetidos
    // por variante + sucursal.

    const agrupados =
        new Map();


    for (const item of items) {

        const idVariante =
            Number(item.id_variante);

        const idSucursal =
            Number(item.id_sucursal);

        const cantidad =
            Number(item.cantidad);


        if (
            !Number.isInteger(idVariante) ||
            !Number.isInteger(idSucursal) ||
            !Number.isInteger(cantidad) ||
            cantidad <= 0
        ) {

            return res.status(400).json({
                mensaje:
                    'Hay productos con datos inválidos'
            });

        }


        // Descuento de esta prenda: por % o por monto en pesos
        const tipoDescuentoLinea =
            item.descuento_tipo === 'porcentaje' || item.descuento_tipo === 'monto'
                ? item.descuento_tipo
                : null;

        const valorDescuentoLinea =
            tipoDescuentoLinea &&
            item.descuento_valor !== '' &&
            item.descuento_valor !== null &&
            item.descuento_valor !== undefined
                ? Number(item.descuento_valor)
                : 0;

        if (
            !Number.isFinite(valorDescuentoLinea) ||
            valorDescuentoLinea < 0 ||
            (tipoDescuentoLinea === 'porcentaje' && valorDescuentoLinea > 100) ||
            (tipoDescuentoLinea === 'monto' && !Number.isInteger(valorDescuentoLinea))
        ) {

            return res.status(400).json({
                mensaje:
                    'El descuento de una prenda no es válido'
            });

        }


        const clave =
            `${idVariante}-${idSucursal}`;


        if (agrupados.has(clave)) {

            // Una prenda repetida no puede llevar descuento:
            // no se sabría a cuál de las dos aplicarlo
            if (
                valorDescuentoLinea > 0 ||
                agrupados.get(clave).descuento_valor > 0
            ) {

                return res.status(400).json({
                    mensaje:
                        'Una misma prenda aparece dos veces con descuento. Júntalas en una sola línea'
                });

            }

            agrupados.get(clave).cantidad +=
                cantidad;

        } else {

            agrupados.set(clave, {
                id_variante:
                    idVariante,

                id_sucursal:
                    idSucursal,

                cantidad:
                    cantidad,

                descuento_tipo:
                    valorDescuentoLinea > 0 ? tipoDescuentoLinea : null,

                descuento_valor:
                    valorDescuentoLinea
            });

        }

    }


    const itemsVenta =
        [...agrupados.values()];


    // Todas las líneas deben salir
    // desde una misma sucursal.

    const sucursales =
        [
            ...new Set(
                itemsVenta.map(
                    item =>
                        item.id_sucursal
                )
            )
        ];


    if (sucursales.length !== 1) {

        return res.status(400).json({
            mensaje:
                'Todos los productos de una venta deben pertenecer a la misma sucursal'
        });

    }


    const idSucursalVenta =
        sucursales[0];


    const client =
        await pool.connect();


    try {

        await client.query('BEGIN');


        // ============================
        // VALIDAR CLIENTE
        // ============================

        if (id_cliente) {

            const cliente =
                await client.query(`
                    SELECT id_cliente
                    FROM clientes
                    WHERE
                        id_cliente = $1
                        AND activo = TRUE
                `, [
                    id_cliente
                ]);


            if (
                cliente.rows.length === 0
            ) {

                await client.query(
                    'ROLLBACK'
                );

                return res.status(400).json({
                    mensaje:
                        'El cliente seleccionado no es válido'
                });

            }

        }


        // ============================
        // VALIDAR PRODUCTOS Y STOCK
        // ============================

        const productosValidados = [];

        let subtotal = 0;
        let montoDescuento = 0;
        let total = 0;


        for (const item of itemsVenta) {

            const resultado =
                await client.query(`
                    SELECT
                        i.id_inventario,
                        i.stock_actual,

                        v.id_variante,
                        v.color,
                        v.talla,

                        p.nombre,
                        p.precio

                    FROM inventario i

                    JOIN variantes v
                        ON i.id_variante =
                           v.id_variante

                    JOIN productos p
                        ON v.id_producto =
                           p.id_producto

                    JOIN sucursales s
                        ON i.id_sucursal =
                           s.id_sucursal

                    WHERE
                        i.id_variante = $1
                        AND i.id_sucursal = $2
                        AND p.activo = TRUE
                        AND s.activo = TRUE

                    FOR UPDATE
                `, [
                    item.id_variante,
                    item.id_sucursal
                ]);


            if (
                resultado.rows.length === 0
            ) {

                await client.query(
                    'ROLLBACK'
                );

                return res.status(404).json({
                    mensaje:
                        'Uno de los productos ya no está disponible'
                });

            }


            const producto =
                resultado.rows[0];


            if (
                producto.stock_actual <
                item.cantidad
            ) {

                await client.query(
                    'ROLLBACK'
                );

                return res.status(400).json({
                    mensaje:
                        `Stock insuficiente para ${producto.nombre} ${producto.color} ${producto.talla}`
                });

            }


            const precio =
                Number(producto.precio);

            // Descuento de la prenda, calculado con el precio real
            const brutoLinea =
                precio *
                item.cantidad;

            const porcentajeLinea =
                item.descuento_tipo === 'porcentaje'
                    ? Math.round(item.descuento_valor * 100) / 100
                    : 0;

            const descuentoLinea =
                item.descuento_tipo === 'porcentaje'
                    ? Math.round(brutoLinea * porcentajeLinea / 100)
                    : item.descuento_tipo === 'monto'
                        ? item.descuento_valor
                        : 0;

            if (descuentoLinea > brutoLinea) {

                await client.query(
                    'ROLLBACK'
                );

                return res.status(400).json({
                    mensaje:
                        `El descuento de ${producto.nombre} no puede ser mayor que su precio`
                });

            }


            subtotal +=
                brutoLinea;

            montoDescuento +=
                descuentoLinea;

            total +=
                brutoLinea -
                descuentoLinea;


            productosValidados.push({

                descuento_porcentaje:
                    porcentajeLinea,

                descuento_monto:
                    descuentoLinea,

                id_inventario:
                    producto.id_inventario,

                id_variante:
                    producto.id_variante,

                id_sucursal:
                    item.id_sucursal,

                stock_actual:
                    producto.stock_actual,

                cantidad:
                    item.cantidad,

                precio:
                    precio

            });

        }


        // ============================
        // TOTAL
        // subtotal = precio bruto antes de descuentos por prenda.
        // descuento_monto = suma de descuentos por prenda.
        // total = monto final a cobrar.
        // No existe descuento general sobre toda la venta.
        // ============================

        const porcentajeDescuento = 0;


        // ============================
        // CREAR VENTA
        // ============================

        const ventaCreada =
            await client.query(`
                INSERT INTO ventas (
                    id_usuario,
                    id_cliente,
                    id_sucursal,
                    canal,
                    estado_pago,
                    subtotal,
                    descuento_porcentaje,
                    descuento_monto,
                    total,
                    metodo_pago,
                    observaciones,
                    fecha_pago
                )

                VALUES (
                    $1,
                    $2,
                    $3,
                    $4,
                    $5::varchar,
                    $6,
                    $7,
                    $8,
                    $9,
                    $10,
                    $11,
                    CASE
                        WHEN $5::varchar = 'Pagado'
                            THEN CURRENT_TIMESTAMP
                        ELSE NULL
                    END
                )

                RETURNING id_venta, fecha
            `, [
                req.session.usuario.id_usuario,
                id_cliente || null,
                idSucursalVenta,
                canalVenta,
                estadoPago,
                subtotal,
                porcentajeDescuento,
                montoDescuento,
                total,
                metodoPago,
                notaVenta
            ]);


        const idVenta =
            ventaCreada.rows[0]
                .id_venta;


        // ============================
        // DETALLES + STOCK
        // ============================

        for (
            const producto
            of productosValidados
        ) {

            await client.query(`
                INSERT INTO detalle_venta (
                    id_venta,
                    id_variante,
                    cantidad,
                    precio_unitario,
                    descuento_porcentaje,
                    descuento_monto
                )

                VALUES (
                    $1,
                    $2,
                    $3,
                    $4,
                    $5,
                    $6
                )
            `, [
                idVenta,
                producto.id_variante,
                producto.cantidad,
                producto.precio,
                producto.descuento_porcentaje,
                producto.descuento_monto
            ]);


            await client.query(`
                UPDATE inventario

                SET stock_actual =
                    stock_actual - $1

                WHERE id_inventario = $2
            `, [
                producto.cantidad,
                producto.id_inventario
            ]);


            await registrarMovimientoStock(client, {
                id_variante: producto.id_variante,
                id_sucursal: producto.id_sucursal,
                tipo: 'Venta',
                stock_anterior: Number(producto.stock_actual),
                stock_nuevo: Number(producto.stock_actual) - producto.cantidad,
                id_usuario: req.session.usuario.id_usuario,
                id_venta: idVenta
            });

        }


        // ============================
        // CONFIRMAR TRANSACCIÓN
        // ============================

        await client.query('COMMIT');


        res.status(201).json({

            mensaje:
                'Venta registrada correctamente',

            idVenta:
                idVenta,

            fecha:
                ventaCreada.rows[0].fecha,

            subtotal:
                subtotal,

            descuento:
                montoDescuento,

            total:
                total

        });


    } catch (error) {

        await client.query(
            'ROLLBACK'
        );


        console.error(error);


        res.status(500).json({
            mensaje:
                'Error al registrar la venta'
        });


    } finally {

        client.release();

    }

});

app.get('/api/opciones-venta', requiereAutenticacion, async (req, res) => {

    try {

        const resultado = await pool.query(`
            SELECT
                v.id_variante,
                s.id_sucursal,
                p.id_producto,
                p.nombre AS producto,
                p.precio,
                ${SQL_VERSION_IMAGEN} AS imagen_version,
                v.color,
                v.talla,
                s.nombre AS sucursal,
                i.stock_actual
            FROM inventario i
            JOIN variantes v
                ON i.id_variante = v.id_variante
            JOIN productos p
                ON v.id_producto = p.id_producto
            JOIN sucursales s
                ON i.id_sucursal = s.id_sucursal
            WHERE
                p.activo = TRUE
                AND s.activo = TRUE
                AND i.stock_actual > 0
            ORDER BY
                p.nombre,
                v.color,
                v.talla,
                s.nombre
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al cargar las opciones de venta'
        });

    }

});

app.get(
    '/api/dashboard',
    requiereAutenticacion,
    async (req, res) => {

        try {

            const usuario =
                req.session.usuario;


            // =====================================
            // DASHBOARD VENDEDORA
            // =====================================

            if (usuario.rol === 'vendedora') {

                const ventasHoy =
                    await pool.query(`
                        SELECT
                            COALESCE(SUM(total), 0) AS total,
                            COUNT(*) AS cantidad
                        FROM ventas
                        WHERE
                            fecha::date = CURRENT_DATE
                            AND id_usuario = $1
                            AND anulada = FALSE
                    `, [
                        usuario.id_usuario
                    ]);


                const stockBajo =
                    await pool.query(`
                        SELECT
                            COUNT(*) AS total
                        FROM inventario
                        WHERE
                            stock_minimo IS NOT NULL
                            AND stock_actual <= stock_minimo
                    `);


                const ultimasVentas =
                    await pool.query(`
                        SELECT
                            v.id_venta,
                            v.fecha,
                            v.total,
                            s.nombre AS sucursal,
                            c.nombre AS cliente

                        FROM ventas v

                        JOIN sucursales s
                            ON v.id_sucursal =
                               s.id_sucursal

                        LEFT JOIN clientes c
                            ON v.id_cliente =
                               c.id_cliente

                        WHERE
                            v.id_usuario = $1
                            AND v.anulada = FALSE

                        ORDER BY
                            v.fecha DESC

                        LIMIT 5
                    `, [
                        usuario.id_usuario
                    ]);


                return res.json({

                    rol:
                        'vendedora',

                    nombre:
                        usuario.nombre,

                    ventasHoy:
                        Number(
                            ventasHoy.rows[0].total
                        ),

                    cantidadVentasHoy:
                        Number(
                            ventasHoy.rows[0].cantidad
                        ),

                    stockBajo:
                        Number(
                            stockBajo.rows[0].total
                        ),

                    ultimasVentas:
                        ultimasVentas.rows

                });

            }


            // =====================================
            // DASHBOARD ADMINISTRADOR
            // =====================================

            const ventasHoy =
                await pool.query(`
                    SELECT
                        COALESCE(SUM(total), 0) AS total
                    FROM ventas
                    WHERE
                        fecha::date = CURRENT_DATE
                        AND anulada = FALSE
                `);


            const ventasMes =
                await pool.query(`
                        SELECT
                        COALESCE(SUM(total), 0) AS total,
                        COALESCE(
                            SUM(total) FILTER (
                                WHERE estado_pago = 'Pendiente'
                            ),
                            0
                        ) AS por_cobrar
                    FROM ventas
                    WHERE
                        DATE_TRUNC('month', fecha) =
                        DATE_TRUNC('month', CURRENT_DATE)
                        AND anulada = FALSE
                `);


            const stockTotal =
                await pool.query(`
                    SELECT
                        COALESCE(SUM(stock_actual), 0)
                        AS total
                    FROM inventario
                `);


            const stockBajo =
                await pool.query(`
                    SELECT
                        COUNT(*) AS total
                    FROM inventario
                    WHERE
                        stock_minimo IS NOT NULL
                        AND stock_actual <= stock_minimo
                `);


            const ventas7Dias =
                await pool.query(`
                    WITH dias AS (
                        SELECT
                            generate_series(
                                CURRENT_DATE - INTERVAL '6 days',
                                CURRENT_DATE,
                                INTERVAL '1 day'
                            )::date AS fecha
                    )

                    SELECT
                        d.fecha,
                        COALESCE(
                            SUM(v.total),
                            0
                        ) AS total

                    FROM dias d

                    LEFT JOIN ventas v
                        ON v.fecha::date = d.fecha
                        AND v.anulada = FALSE

                    GROUP BY d.fecha

                    ORDER BY d.fecha
                `);


            const ventasSucursal =
                await pool.query(`
                    SELECT
                        s.nombre AS sucursal,
                        COALESCE(
                            SUM(v.total),
                            0
                        ) AS total

                    FROM sucursales s

                    LEFT JOIN ventas v
                        ON v.id_sucursal =
                        s.id_sucursal
                        AND v.anulada = FALSE
                        AND DATE_TRUNC(
                            'month',
                            v.fecha
                        ) =
                        DATE_TRUNC(
                            'month',
                            CURRENT_DATE
                        )

                    WHERE
                        s.activo = TRUE

                    GROUP BY
                        s.id_sucursal,
                        s.nombre

                    ORDER BY
                        s.nombre
                `);


            const productosMasVendidos =
                await pool.query(`
                    SELECT
                        p.nombre AS producto,
                        SUM(d.cantidad) AS cantidad

                    FROM detalle_venta d

                    JOIN ventas ve
                        ON d.id_venta =
                           ve.id_venta

                    JOIN variantes va
                        ON d.id_variante =
                           va.id_variante

                    JOIN productos p
                        ON va.id_producto =
                           p.id_producto

                    WHERE
                        ve.anulada = FALSE
                        AND DATE_TRUNC(
                            'month',
                            ve.fecha
                        ) =
                        DATE_TRUNC(
                            'month',
                            CURRENT_DATE
                        )

                    GROUP BY
                        p.id_producto,
                        p.nombre

                    ORDER BY
                        cantidad DESC

                    LIMIT 5
                `);


            res.json({

                rol:
                    'administrador',

                nombre:
                    usuario.nombre,

                ventasHoy:
                    Number(
                        ventasHoy.rows[0].total
                    ),

                ventasMes:
                    Number(
                        ventasMes.rows[0].total
                    ),

                    
                porCobrarMes:
                    Number(
                        ventasMes.rows[0].por_cobrar
                    ),

                stockTotal:
                    Number(
                        stockTotal.rows[0].total
                    ),

                stockBajo:
                    Number(
                        stockBajo.rows[0].total
                    ),

                ventas7Dias:
                    ventas7Dias.rows,

                ventasSucursal:
                    ventasSucursal.rows,

                productosMasVendidos:
                    productosMasVendidos.rows

            });


        } catch (error) {

            console.error(
                'Error al cargar dashboard:',
                error
            );


            res.status(500).json({
                mensaje:
                    'Error al cargar dashboard'
            });

        }

    }
);

app.get('/api/categorias', requiereAutenticacion, async (req, res) => {

    try {

        const resultado = await pool.query(`
            SELECT
                id_categoria,
                nombre
            FROM categorias
            WHERE activo = TRUE
            ORDER BY nombre
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener categorías'
        });

    }

});

app.get('/api/productos', requiereAutenticacion, async (req, res) => {

    try {

        const resultado = await pool.query(`
            SELECT
                p.id_producto,
                p.nombre,
                p.descripcion,
                p.id_categoria,
                p.precio,
                p.activo,
                c.nombre AS categoria,
                ${SQL_VERSION_IMAGEN} AS imagen_version
            FROM productos p
            JOIN categorias c
                ON p.id_categoria = c.id_categoria
            ORDER BY p.nombre
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener productos'
        });

    }

});

// =====================================
// FOTO DEL PRODUCTO
// Se guarda en la tabla producto_imagenes (una por producto).
// =====================================

const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES_IMAGEN = 2 * 1024 * 1024;

// Revisa que los bytes sean de verdad una imagen del tipo indicado
function esImagenValida(datos, tipo) {

    if (tipo === 'image/jpeg') {
        return datos[0] === 0xFF && datos[1] === 0xD8 && datos[2] === 0xFF;
    }

    if (tipo === 'image/png') {
        return datos.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]));
    }

    if (tipo === 'image/webp') {
        return datos.subarray(0, 4).toString('ascii') === 'RIFF' &&
            datos.subarray(8, 12).toString('ascii') === 'WEBP';
    }

    return false;

}

// Versión de la foto (para que el navegador la guarde en caché
// y la vuelva a pedir solo cuando cambia). Se usa en varios SELECT.
const SQL_VERSION_IMAGEN = `(
    SELECT FLOOR(EXTRACT(EPOCH FROM pi.actualizada) * 1000)::bigint
    FROM producto_imagenes pi
    WHERE pi.id_producto = p.id_producto
)`;


app.get('/api/productos/:id/imagen', requiereAutenticacion, async (req, res) => {

    const idProducto = Number(req.params.id);

    if (!esIdValido(idProducto)) {
        return res.status(400).json({ mensaje: 'Producto no válido' });
    }

    try {

        const resultado = await pool.query(
            'SELECT datos, tipo FROM producto_imagenes WHERE id_producto = $1',
            [idProducto]
        );

        if (resultado.rowCount === 0) {
            return res.status(404).json({ mensaje: 'El producto no tiene foto' });
        }

        res.set({
            'Content-Type': resultado.rows[0].tipo,
            'X-Content-Type-Options': 'nosniff',
            // La URL lleva ?v=<versión>: si la foto cambia, cambia la URL
            'Cache-Control': req.query.v
                ? 'private, max-age=31536000, immutable'
                : 'private, no-cache'
        });

        res.send(resultado.rows[0].datos);

    } catch (error) {

        console.error(error);

        res.status(500).json({ mensaje: 'Error al obtener la foto' });

    }

});


app.put('/api/productos/:id/imagen', requiereAdmin, async (req, res) => {

    const idProducto = Number(req.params.id);

    if (!esIdValido(idProducto)) {
        return res.status(400).json({ mensaje: 'Producto no válido' });
    }

    const texto =
        typeof req.body?.imagen === 'string'
            ? req.body.imagen
            : '';

    const partes =
        texto.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);

    if (!partes) {
        return res.status(400).json({ mensaje: 'La foto debe ser JPG, PNG o WebP' });
    }

    const tipo = partes[1];
    const datos = Buffer.from(partes[2], 'base64');

    if (datos.length === 0 || datos.length > MAX_BYTES_IMAGEN) {
        return res.status(400).json({ mensaje: 'La foto es demasiado grande (máximo 2 MB)' });
    }

    if (!TIPOS_IMAGEN.includes(tipo) || !esImagenValida(datos, tipo)) {
        return res.status(400).json({ mensaje: 'El archivo no es una imagen válida' });
    }

    try {

        const existe = await pool.query(
            'SELECT 1 FROM productos WHERE id_producto = $1',
            [idProducto]
        );

        if (existe.rowCount === 0) {
            return res.status(404).json({ mensaje: 'El producto no existe' });
        }

        const resultado = await pool.query(`
            INSERT INTO producto_imagenes (id_producto, datos, tipo, actualizada)
            VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
            ON CONFLICT (id_producto) DO UPDATE SET
                datos = EXCLUDED.datos,
                tipo = EXCLUDED.tipo,
                actualizada = EXCLUDED.actualizada
            RETURNING FLOOR(EXTRACT(EPOCH FROM actualizada) * 1000)::bigint AS imagen_version
        `, [
            idProducto,
            datos,
            tipo
        ]);

        res.json({
            mensaje: 'Foto guardada correctamente',
            imagen_version: resultado.rows[0].imagen_version
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({ mensaje: 'Error al guardar la foto' });

    }

});


app.delete('/api/productos/:id/imagen', requiereAdmin, async (req, res) => {

    const idProducto = Number(req.params.id);

    if (!esIdValido(idProducto)) {
        return res.status(400).json({ mensaje: 'Producto no válido' });
    }

    try {

        await pool.query(
            'DELETE FROM producto_imagenes WHERE id_producto = $1',
            [idProducto]
        );

        res.json({ mensaje: 'Foto eliminada' });

    } catch (error) {

        console.error(error);

        res.status(500).json({ mensaje: 'Error al eliminar la foto' });

    }

});


app.get('/api/productos/:id/variantes', requiereAutenticacion, async (req, res) => {

    const idProducto = Number(req.params.id);

    if (!Number.isInteger(idProducto) || idProducto <= 0) {
        return res.status(400).json({
            mensaje: 'Producto inválido'
        });
    }

    try {

        const resultado = await pool.query(`
            SELECT
                v.id_variante,
                v.talla,
                v.color,
                v.sku,
                COALESCE(
                    MAX(CASE WHEN s.nombre = 'Rancagua' THEN i.stock_actual END),
                    0
                ) AS stock_rancagua,
                MAX(CASE WHEN s.nombre = 'Rancagua' THEN i.stock_minimo END) AS minimo_rancagua,
                COALESCE(
                    MAX(CASE WHEN s.nombre = 'Bodega' THEN i.stock_actual END),
                    0
                ) AS stock_bodega,
                MAX(CASE WHEN s.nombre = 'Bodega' THEN i.stock_minimo END) AS minimo_bodega
            FROM variantes v
            LEFT JOIN inventario i
                ON v.id_variante = i.id_variante
            LEFT JOIN sucursales s
                ON i.id_sucursal = s.id_sucursal
            WHERE v.id_producto = $1
            GROUP BY
                v.id_variante,
                v.talla,
                v.color,
                v.sku
            ORDER BY
                v.color,
                v.talla
        `, [idProducto]);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener variantes del producto'
        });

    }

});

app.post('/api/productos', requiereAdmin, async (req, res) => {

    const validacion = validarDatosProducto(req.body);

    if (validacion.error) {

        return res.status(400).json({
            mensaje: validacion.error
        });

    }

    const producto = validacion.datos;

    try {

        const resultado = await pool.query(`
            INSERT INTO productos (
                nombre,
                descripcion,
                id_categoria,
                precio
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [
            producto.nombre,
            producto.descripcion,
            producto.id_categoria,
            producto.precio
        ]);

        res.status(201).json({
            mensaje: 'Producto agregado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {

        console.error(error);

        // La categoría no existe
        if (error.code === '23503') {

            return res.status(400).json({
                mensaje: 'La categoría seleccionada no existe'
            });

        }

        res.status(500).json({
            mensaje: 'Error al agregar producto'
        });

    }

});

// Normaliza tallas a un formato único: mayúsculas, sin espacios
// y con prefijo numérico (XXL -> 2XL, XXXL -> 3XL, ...)
const normalizarTalla = talla => {

    if (typeof talla !== 'string') {
        return '';
    }

    const limpia = talla.trim().toUpperCase().replace(/\s+/g, '');

    const multiX = limpia.match(/^(X{2,})L$/);

    return multiX
        ? `${multiX[1].length}XL`
        : limpia;

};

app.post('/api/variantes', requiereAdmin, async (req, res) => {

    const {
        id_producto,
        talla: tallaRecibida,
        color,
        sku,
        stock_rancagua,
        minimo_rancagua,
        stock_bodega,
        minimo_bodega
    } = req.body;

    const talla = normalizarTalla(tallaRecibida);

    if (!id_producto || !talla || !color) {
        return res.status(400).json({
            mensaje: 'Producto, talla y color son obligatorios'
        });
    }

    
    // Stock: entero >= 0 (vacío = 0)
    const validarStock = valor => {

        if (valor === '' || valor === null || valor === undefined) {
            return 0;
        }

        const numero = Number(valor);

        return Number.isInteger(numero) && numero >= 0
            ? numero
            : NaN;

    };

    // Mínimo: entero >= 0 (vacío = sin mínimo)
    const validarMinimo = valor => {

        if (valor === '' || valor === null || valor === undefined) {
            return null;
        }

        const numero = Number(valor);

        return Number.isInteger(numero) && numero >= 0
            ? numero
            : NaN;

    };

    const stockRancagua = validarStock(stock_rancagua);
    const stockBodega = validarStock(stock_bodega);
    const minimoRancagua = validarMinimo(minimo_rancagua);
    const minimoBodega = validarMinimo(minimo_bodega);

    if (
        Number.isNaN(stockRancagua) ||
        Number.isNaN(stockBodega) ||
        Number.isNaN(minimoRancagua) ||
        Number.isNaN(minimoBodega)
    ) {

        return res.status(400).json({
            mensaje:
                'Los valores de stock deben ser números enteros iguales o mayores a 0'
        });

    }

    const client = await pool.connect();

    try {

        await client.query('BEGIN');

        // Crear variante
        const varianteCreada = await client.query(`
            INSERT INTO variantes (
                id_producto,
                talla,
                color,
                sku
            )
            VALUES ($1, $2, $3, $4)
            RETURNING id_variante
        `, [
            id_producto,
            talla,
            color,
            sku || null
        ]);

        const idVariante =
            varianteCreada.rows[0].id_variante;


        // Buscar las sucursales
        const sucursales = await client.query(`
            SELECT id_sucursal, nombre
            FROM sucursales
            WHERE activo = TRUE
        `);


        const rancagua = sucursales.rows.find(
            sucursal => sucursal.nombre === 'Rancagua'
        );

        const bodega = sucursales.rows.find(
            sucursal => sucursal.nombre === 'Bodega'
        );


        // Inventario Rancagua
        if (rancagua) {

            await client.query(`
                INSERT INTO inventario (
                    id_variante,
                    id_sucursal,
                    stock_actual,
                    stock_minimo
                )
                VALUES ($1, $2, $3, $4)
            `, [
                idVariante,
                rancagua.id_sucursal,
                stockRancagua,
                minimoRancagua
            ]);

            await registrarMovimientoStock(client, {
                id_variante: idVariante,
                id_sucursal: rancagua.id_sucursal,
                tipo: 'Stock inicial',
                stock_anterior: 0,
                stock_nuevo: stockRancagua,
                id_usuario: req.session.usuario.id_usuario
            });

        }


        // Inventario Bodega
        if (bodega) {

            await client.query(`
                INSERT INTO inventario (
                    id_variante,
                    id_sucursal,
                    stock_actual,
                    stock_minimo
                )
                VALUES ($1, $2, $3, $4)
            `, [
                idVariante,
                bodega.id_sucursal,
                stockBodega,
                minimoBodega
            ]);

            await registrarMovimientoStock(client, {
                id_variante: idVariante,
                id_sucursal: bodega.id_sucursal,
                tipo: 'Stock inicial',
                stock_anterior: 0,
                stock_nuevo: stockBodega,
                id_usuario: req.session.usuario.id_usuario
            });

        }


        await client.query('COMMIT');

        res.status(201).json({
            mensaje: 'Variante agregada correctamente'
        });

    } catch (error) {

        await client.query('ROLLBACK');

        console.error(error);

        if (error.code === '23505') {

            return res.status(400).json({
                mensaje:
                    'Esta variante o SKU ya está registrado'
            });

        }

        res.status(500).json({
            mensaje: 'Error al agregar variante'
        });

    } finally {

        client.release();

    }

});

app.put('/api/variantes/:id', requiereAdmin, async (req, res) => {

    const idVariante =
        Number(req.params.id);

    const {
        talla,
        color,
        sku,
        stock_rancagua,
        minimo_rancagua,
        stock_bodega,
        minimo_bodega
    } = req.body;

    const tallaLimpia = normalizarTalla(talla);

    const colorLimpio =
        typeof color === 'string'
            ? color.trim()
            : '';

    const skuLimpio =
        typeof sku === 'string'
            ? sku.trim()
            : '';

    const convertirStock = valor => {

        const numero =
            Number(valor);

        return Number.isInteger(numero) &&
            numero >= 0
            ? numero
            : null;

    };

    const convertirMinimo = valor => {

        if (
            valor === '' ||
            valor === null ||
            valor === undefined
        ) {

            return null;

        }

        const numero =
            Number(valor);

        return Number.isInteger(numero) &&
            numero >= 0
            ? numero
            : NaN;

    };

    const stockRancagua =
        convertirStock(
            stock_rancagua
        );

    const stockBodega =
        convertirStock(
            stock_bodega
        );

    const minimoRancagua =
        convertirMinimo(
            minimo_rancagua
        );

    const minimoBodega =
        convertirMinimo(
            minimo_bodega
        );

    if (
        !Number.isInteger(idVariante) ||
        idVariante <= 0
    ) {

        return res.status(400).json({
            mensaje:
                'Variante no válida'
        });

    }

    if (
        !tallaLimpia ||
        !colorLimpio
    ) {

        return res.status(400).json({
            mensaje:
                'Talla y color son obligatorios'
        });

    }

    if (
        stockRancagua === null ||
        stockBodega === null ||
        Number.isNaN(minimoRancagua) ||
        Number.isNaN(minimoBodega)
    ) {

        return res.status(400).json({
            mensaje:
                'Los valores de stock deben ser números enteros iguales o mayores a 0'
        });

    }

    const client =
        await pool.connect();

    try {

        await client.query(
            'BEGIN'
        );

        const varianteActualizada =
            await client.query(`
                UPDATE variantes
                SET
                    talla = $1,
                    color = $2,
                    sku = $3
                WHERE id_variante = $4
                RETURNING
                    id_variante,
                    id_producto,
                    talla,
                    color,
                    sku
            `, [
                tallaLimpia,
                colorLimpio,
                skuLimpio || null,
                idVariante
            ]);

        if (
            varianteActualizada.rows.length === 0
        ) {

            await client.query(
                'ROLLBACK'
            );

            return res.status(404).json({
                mensaje:
                    'Variante no encontrada'
            });

        }

        const sucursales =
            await client.query(`
                SELECT
                    id_sucursal,
                    nombre
                FROM sucursales
                WHERE nombre IN ('Rancagua', 'Bodega')
            `);

        const datosSucursal = [
            {
                nombre:
                    'Rancagua',
                stock:
                    stockRancagua,
                minimo:
                    minimoRancagua
            },
            {
                nombre:
                    'Bodega',
                stock:
                    stockBodega,
                minimo:
                    minimoBodega
            }
        ];

        // Stock que había antes del cambio (para el registro)
        const stockPrevio =
            await client.query(`
                SELECT
                    id_sucursal,
                    stock_actual
                FROM inventario
                WHERE id_variante = $1
                FOR UPDATE
            `, [
                idVariante
            ]);

        for (
            const datos
            of datosSucursal
        ) {

            const sucursal =
                sucursales.rows.find(
                    item =>
                        item.nombre ===
                        datos.nombre
                );

            if (!sucursal) {

                await client.query(
                    'ROLLBACK'
                );

                return res.status(500).json({
                    mensaje:
                        'No se encontró la sucursal ' +
                        datos.nombre
                });

            }

            await client.query(`
                INSERT INTO inventario (
                    id_variante,
                    id_sucursal,
                    stock_actual,
                    stock_minimo
                )
                VALUES ($1, $2, $3, $4)

                ON CONFLICT (
                    id_variante,
                    id_sucursal
                )

                DO UPDATE SET
                    stock_actual =
                        EXCLUDED.stock_actual,
                    stock_minimo =
                        EXCLUDED.stock_minimo
            `, [
                idVariante,
                sucursal.id_sucursal,
                datos.stock,
                datos.minimo
            ]);

            const previo =
                stockPrevio.rows.find(
                    fila =>
                        fila.id_sucursal ===
                        sucursal.id_sucursal
                );

            await registrarMovimientoStock(client, {
                id_variante: idVariante,
                id_sucursal: sucursal.id_sucursal,
                tipo: 'Edición de variante',
                stock_anterior: previo ? Number(previo.stock_actual) : 0,
                stock_nuevo: datos.stock,
                id_usuario: req.session.usuario.id_usuario
            });

        }

        await client.query(
            'COMMIT'
        );

        res.json({
            mensaje:
                'Variante actualizada correctamente',
            variante:
                varianteActualizada.rows[0]
        });

    } catch (error) {

        await client.query(
            'ROLLBACK'
        );

        console.error(
            'Error al actualizar variante:',
            error
        );

        if (
            error.code === '23505'
        ) {

            return res.status(400).json({
                mensaje:
                    'Ya existe una variante con esa talla/color o el SKU ya está registrado'
            });

        }

        res.status(500).json({
            mensaje:
                'Error al actualizar variante'
        });

    } finally {

        client.release();

    }

});


app.patch('/api/productos/:id/estado', requiereAdmin, async (req, res) => {

    const idProducto = Number(req.params.id);
    const { activo } = req.body;

    if (!esIdValido(idProducto) || typeof activo !== 'boolean') {

        return res.status(400).json({
            mensaje: 'Datos de producto no válidos'
        });

    }

    try {

        const resultado = await pool.query(`
            UPDATE productos
            SET activo = $1
            WHERE id_producto = $2
            RETURNING id_producto, nombre, activo
        `, [
            activo,
            idProducto
        ]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Producto no encontrado'
            });
        }

        res.json({
            mensaje: activo
                ? 'Producto reactivado correctamente'
                : 'Producto desactivado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al cambiar el estado del producto'
        });

    }

});

app.put('/api/productos/:id', requiereAdmin, async (req, res) => {

    const idProducto = Number(req.params.id);

    if (!esIdValido(idProducto)) {

        return res.status(400).json({
            mensaje: 'Producto no válido'
        });

    }

    const validacion = validarDatosProducto(req.body);

    if (validacion.error) {

        return res.status(400).json({
            mensaje: validacion.error
        });

    }

    const producto = validacion.datos;

    try {

        const resultado = await pool.query(`
            UPDATE productos
            SET
                nombre = $1,
                descripcion = $2,
                id_categoria = $3,
                precio = $4
            WHERE id_producto = $5
            RETURNING *
        `, [
            producto.nombre,
            producto.descripcion,
            producto.id_categoria,
            producto.precio,
            idProducto
        ]);

        if (resultado.rows.length === 0) {

            return res.status(404).json({
                mensaje: 'Producto no encontrado'
            });

        }

        res.json({
            mensaje: 'Producto actualizado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {

        console.error(error);

        if (error.code === '23503') {

            return res.status(400).json({
                mensaje: 'La categoría seleccionada no existe'
            });

        }

        res.status(500).json({
            mensaje: 'Error al actualizar producto'
        });

    }

});

app.patch('/api/inventario/:id', requiereAdmin, async (req, res) => {

    const idInventario = Number(req.params.id);

    const {
        stock_actual,
        stock_minimo
    } = req.body;

    if (!esIdValido(idInventario)) {

        return res.status(400).json({
            mensaje: 'Registro de inventario no válido'
        });

    }

    const stockActualNumero = Number(stock_actual);

    const stockMinimoNumero =
        stock_minimo === '' ||
            stock_minimo === null ||
            stock_minimo === undefined
            ? null
            : Number(stock_minimo);

    const motivo =
        typeof req.body.motivo === 'string'
            ? req.body.motivo.trim()
            : '';

    // Validaciones
    if (
        !Number.isInteger(stockActualNumero) ||
        stockActualNumero < 0
    ) {
        return res.status(400).json({
            mensaje: 'El stock actual debe ser un número entero igual o mayor a 0'
        });
    }

    if (
        stockMinimoNumero !== null &&
        (
            !Number.isInteger(stockMinimoNumero) ||
            stockMinimoNumero < 0
        )
    ) {
        return res.status(400).json({
            mensaje: 'El stock mínimo debe ser un número entero igual o mayor a 0'
        });
    }

    if (motivo.length > 200) {
        return res.status(400).json({
            mensaje: 'El motivo no puede superar los 200 caracteres'
        });
    }

    const client = await pool.connect();

    try {

        await client.query('BEGIN');

        // Stock actual antes del cambio (bloqueado hasta terminar)
        const anterior = await client.query(`
            SELECT
                id_variante,
                id_sucursal,
                stock_actual
            FROM inventario
            WHERE id_inventario = $1
            FOR UPDATE
        `, [
            idInventario
        ]);

        if (anterior.rows.length === 0) {

            await client.query('ROLLBACK');

            return res.status(404).json({
                mensaje: 'Registro de inventario no encontrado'
            });

        }

        const resultado = await client.query(`
            UPDATE inventario
            SET
                stock_actual = $1,
                stock_minimo = $2
            WHERE id_inventario = $3
            RETURNING *
        `, [
            stockActualNumero,
            stockMinimoNumero,
            idInventario
        ]);

        await registrarMovimientoStock(client, {
            id_variante: anterior.rows[0].id_variante,
            id_sucursal: anterior.rows[0].id_sucursal,
            tipo: 'Ajuste manual',
            stock_anterior: Number(anterior.rows[0].stock_actual),
            stock_nuevo: stockActualNumero,
            motivo: motivo,
            id_usuario: req.session.usuario.id_usuario
        });

        await client.query('COMMIT');

        res.json({
            mensaje: 'Inventario actualizado correctamente',
            inventario: resultado.rows[0]
        });

    } catch (error) {

        await client.query('ROLLBACK');

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al actualizar inventario'
        });

    } finally {

        client.release();

    }

});


// =====================================
// VER MOVIMIENTOS DE STOCK
// - /api/inventario/:id/movimientos -> de un producto/talla/sucursal
// - /api/movimientos-stock          -> los más recientes de todo
// =====================================

const CONSULTA_MOVIMIENTOS = `
    SELECT
        m.id_movimiento,
        m.fecha,
        m.tipo,
        m.stock_anterior,
        m.stock_nuevo,
        m.stock_nuevo - m.stock_anterior AS diferencia,
        m.motivo,
        m.id_venta,
        u.nombre AS usuario,
        p.nombre AS producto,
        va.color,
        va.talla,
        s.nombre AS sucursal
    FROM movimientos_stock m
    JOIN variantes va
        ON m.id_variante = va.id_variante
    JOIN productos p
        ON va.id_producto = p.id_producto
    JOIN sucursales s
        ON m.id_sucursal = s.id_sucursal
    LEFT JOIN usuarios u
        ON m.id_usuario = u.id_usuario
`;

app.get('/api/inventario/:id/movimientos', requiereAutenticacion, async (req, res) => {

    const idInventario = Number(req.params.id);

    if (!esIdValido(idInventario)) {

        return res.status(400).json({
            mensaje: 'Registro de inventario no válido'
        });

    }

    try {

        const resultado = await pool.query(`
            ${CONSULTA_MOVIMIENTOS}
            JOIN inventario i
                ON i.id_variante = m.id_variante
                AND i.id_sucursal = m.id_sucursal
            WHERE i.id_inventario = $1
            ORDER BY m.fecha DESC, m.id_movimiento DESC
            LIMIT 100
        `, [
            idInventario
        ]);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener los movimientos de stock'
        });

    }

});

app.get('/api/movimientos-stock', requiereAutenticacion, async (req, res) => {

    try {

        const resultado = await pool.query(`
            ${CONSULTA_MOVIMIENTOS}
            ORDER BY m.fecha DESC, m.id_movimiento DESC
            LIMIT 100
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener los movimientos de stock'
        });

    }

});

app.get('/api/clientes/opciones', requiereAutenticacion, async (req, res) => {

    try {

        const resultado =
            await pool.query(`
                    SELECT
                        id_cliente,
                        nombre,
                        rut
                    FROM clientes
                    WHERE activo = TRUE
                    ORDER BY nombre
                `);

        res.json(
            resultado.rows
        );

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje:
                'Error al obtener clientes'
        });

    }

}
);



app.get('/api/clientes', requiereAutenticacion, async (req, res) => {

    try {

        const resultado = await pool.query(`
            SELECT
                id_cliente,
                nombre,
                rut,
                telefono,
                correo,
                direccion,
                comuna,
                activo
            FROM clientes
            ORDER BY nombre
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener clientes'
        });

    }

});

app.post('/api/clientes', requiereAutenticacion, async (req, res) => {

    const validacion = validarDatosCliente(req.body);

    if (validacion.error) {

        return res.status(400).json({
            mensaje: validacion.error
        });

    }

    const cliente = validacion.datos;

    try {

        const resultado = await pool.query(`
            INSERT INTO clientes (
                nombre,
                rut,
                telefono,
                correo,
                direccion,
                comuna
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [
            cliente.nombre,
            cliente.rut,
            cliente.telefono,
            cliente.correo,
            cliente.direccion,
            cliente.comuna
        ]);

        res.status(201).json({
            mensaje: 'Cliente agregado correctamente',
            cliente: resultado.rows[0]
        });

    } catch (error) {

        console.error(error);

        if (error.code === '23505') {

            return res.status(400).json({
                mensaje: 'El RUT ingresado ya está registrado'
            });

        }

        res.status(500).json({
            mensaje: 'Error al agregar cliente'
        });

    }

});

app.put('/api/clientes/:id', requiereAutenticacion, async (req, res) => {

    const idCliente = Number(req.params.id);

    if (!esIdValido(idCliente)) {

        return res.status(400).json({
            mensaje: 'Cliente no válido'
        });

    }

    const validacion = validarDatosCliente(req.body);

    if (validacion.error) {

        return res.status(400).json({
            mensaje: validacion.error
        });

    }

    const cliente = validacion.datos;

    try {

        const resultado = await pool.query(`
            UPDATE clientes
            SET
                nombre = $1,
                rut = $2,
                telefono = $3,
                correo = $4,
                direccion = $5,
                comuna = $6
            WHERE id_cliente = $7
            RETURNING *
        `, [
            cliente.nombre,
            cliente.rut,
            cliente.telefono,
            cliente.correo,
            cliente.direccion,
            cliente.comuna,
            idCliente
        ]);

        if (resultado.rows.length === 0) {

            return res.status(404).json({
                mensaje: 'Cliente no encontrado'
            });

        }

        res.json({
            mensaje: 'Cliente actualizado correctamente',
            cliente: resultado.rows[0]
        });

    } catch (error) {

        console.error(error);

        if (error.code === '23505') {

            return res.status(400).json({
                mensaje: 'El RUT ingresado ya está registrado'
            });

        }

        res.status(500).json({
            mensaje: 'Error al actualizar cliente'
        });

    }

});

app.patch('/api/clientes/:id/estado', requiereAdmin, async (req, res) => {

    const idCliente = Number(req.params.id);
    const { activo } = req.body;

    if (!esIdValido(idCliente) || typeof activo !== 'boolean') {

        return res.status(400).json({
            mensaje: 'Datos de cliente no válidos'
        });

    }

    try {

        const resultado = await pool.query(`
            UPDATE clientes
            SET activo = $1
            WHERE id_cliente = $2
            RETURNING *
        `, [
            activo,
            idCliente
        ]);

        if (resultado.rows.length === 0) {

            return res.status(404).json({
                mensaje: 'Cliente no encontrado'
            });

        }

        res.json({
            mensaje: activo
                ? 'Cliente reactivado correctamente'
                : 'Cliente desactivado correctamente'
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al cambiar el estado del cliente'
        });

    }

});

app.get('/api/ventas', requiereAutenticacion, async (req, res) => {

    try {

        const resultado = await pool.query(`
                        SELECT
                v.id_venta,
                v.fecha,
                v.canal,
                v.estado_pago,
                v.fecha_pago,
                v.subtotal,
                v.descuento_porcentaje,
                v.descuento_monto,
                v.total,
                v.metodo_pago,
                v.observaciones,
                v.anulada,
                v.fecha_anulacion,
                v.motivo_anulacion,
                ua.nombre AS anulada_por,
                s.nombre AS sucursal,
                c.nombre AS cliente,

                -- Prendas vendidas, para mostrarlas en la tabla
                COALESCE((
                    SELECT json_agg(
                        json_build_object(
                            'nombre', p.nombre,
                            'talla', va.talla,
                            'color', va.color,
                            'cantidad', d.cantidad
                        )
                        ORDER BY d.id_detalle
                    )
                    FROM detalle_venta d
                    JOIN variantes va
                        ON d.id_variante = va.id_variante
                    JOIN productos p
                        ON va.id_producto = p.id_producto
                    WHERE d.id_venta = v.id_venta
                ), '[]'::json) AS productos
            FROM ventas v
            JOIN sucursales s
                ON v.id_sucursal = s.id_sucursal
            LEFT JOIN clientes c
                ON v.id_cliente = c.id_cliente
            LEFT JOIN usuarios ua
                ON v.id_usuario_anulacion = ua.id_usuario
            ORDER BY v.fecha DESC, v.id_venta DESC
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener historial de ventas'
        });

    }

});

// =====================================
// MARCAR VENTA PENDIENTE COMO PAGADA
// Solo permite pasar de Pendiente a Pagado
// y guarda la fecha en que se pagó.
// =====================================

app.put('/api/ventas/:id/pago',requiereAutenticacion, async (req, res) => {

    const idVenta = Number(req.params.id);

    if (!Number.isInteger(idVenta) || idVenta <= 0) {

        return res.status(400).json({
            mensaje: 'Venta no válida'
        });

    }

    const metodoPago =
        typeof req.body?.metodo_pago === 'string'
            ? req.body.metodo_pago.trim()
            : '';

    if (!METODOS_PAGO.includes(metodoPago)) {

        return res.status(400).json({
            mensaje: 'Elige el método de pago: Efectivo, Transferencia o Tarjeta'
        });

    }

    try {

        const resultado = await pool.query(`
            UPDATE ventas
            SET
                estado_pago = 'Pagado',
                fecha_pago = CURRENT_TIMESTAMP,
                metodo_pago = $2
            WHERE id_venta = $1
                AND estado_pago = 'Pendiente'
                AND anulada = FALSE
                AND (
                    $3 = 'administrador'
                    OR id_usuario = $4
                )
            RETURNING
                id_venta,
                estado_pago,
                fecha_pago,
                metodo_pago
        `, [
            idVenta,
            metodoPago,
            req.session.usuario.rol,
            req.session.usuario.id_usuario
        ]);

        if (resultado.rowCount === 0) {

            const existe = await pool.query(
                'SELECT id_usuario, estado_pago, anulada FROM ventas WHERE id_venta = $1',
                [idVenta]
            );

            if (existe.rowCount === 0) {

                return res.status(404).json({
                    mensaje: 'La venta no existe'
                });

            }

            if (
                req.session.usuario.rol !== 'administrador' &&
                Number(existe.rows[0].id_usuario) !==
                    Number(req.session.usuario.id_usuario)
            ) {

                return res.status(403).json({
                    mensaje: 'Solo puedes marcar como pagadas las ventas registradas por ti'
                });

            }

            if (existe.rows[0].anulada) {

                return res.status(409).json({
                    mensaje: 'No se puede cobrar una venta anulada'
                });

            }

            return res.status(409).json({
                mensaje: 'Esta venta ya estaba pagada'
            });

        }

        res.json({
            mensaje: 'Venta marcada como pagada',
            venta: resultado.rows[0]
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al actualizar el estado de pago'
        });

    }

});

// =====================================
// ANULAR VENTA (solo administrador)
// Devuelve el stock a la sucursal de la venta
// y la deja marcada como anulada (no se borra).
// =====================================

app.post('/api/ventas/:id/anular', requiereAdmin, async (req, res) => {

    const idVenta = Number(req.params.id);

    const motivo =
        typeof req.body.motivo === 'string'
            ? req.body.motivo.trim()
            : '';

    if (!Number.isInteger(idVenta) || idVenta <= 0) {

        return res.status(400).json({
            mensaje: 'Venta no válida'
        });

    }

    if (motivo.length < 5) {

        return res.status(400).json({
            mensaje: 'Escribe el motivo de la anulación (mínimo 5 caracteres)'
        });

    }

    if (motivo.length > 300) {

        return res.status(400).json({
            mensaje: 'El motivo no puede superar los 300 caracteres'
        });

    }

    const client = await pool.connect();

    try {

        await client.query('BEGIN');

        // Se bloquea la venta para que no la anulen dos veces a la vez
        const venta = await client.query(`
            SELECT
                id_venta,
                id_sucursal,
                anulada
            FROM ventas
            WHERE id_venta = $1
            FOR UPDATE
        `, [
            idVenta
        ]);

        if (venta.rows.length === 0) {

            await client.query('ROLLBACK');

            return res.status(404).json({
                mensaje: 'La venta no existe'
            });

        }

        if (venta.rows[0].anulada) {

            await client.query('ROLLBACK');

            return res.status(409).json({
                mensaje: 'Esta venta ya estaba anulada'
            });

        }

        // Devolver el stock de cada producto a la sucursal de la venta
        const detalles = await client.query(`
            SELECT
                id_variante,
                SUM(cantidad) AS cantidad
            FROM detalle_venta
            WHERE id_venta = $1
            GROUP BY id_variante
        `, [
            idVenta
        ]);

        for (const detalle of detalles.rows) {

            const devuelto = await client.query(`
                INSERT INTO inventario (
                    id_variante,
                    id_sucursal,
                    stock_actual
                )
                VALUES ($1, $2, $3)

                ON CONFLICT (
                    id_variante,
                    id_sucursal
                )

                DO UPDATE SET
                    stock_actual =
                        inventario.stock_actual + EXCLUDED.stock_actual

                RETURNING stock_actual
            `, [
                detalle.id_variante,
                venta.rows[0].id_sucursal,
                Number(detalle.cantidad)
            ]);

            const stockNuevo =
                Number(devuelto.rows[0].stock_actual);

            await registrarMovimientoStock(client, {
                id_variante: detalle.id_variante,
                id_sucursal: venta.rows[0].id_sucursal,
                tipo: 'Anulación de venta',
                stock_anterior: stockNuevo - Number(detalle.cantidad),
                stock_nuevo: stockNuevo,
                motivo: motivo,
                id_usuario: req.session.usuario.id_usuario,
                id_venta: idVenta
            });

        }

        const resultado = await client.query(`
            UPDATE ventas
            SET
                anulada = TRUE,
                fecha_anulacion = CURRENT_TIMESTAMP,
                motivo_anulacion = $1,
                id_usuario_anulacion = $2
            WHERE id_venta = $3
            RETURNING
                id_venta,
                anulada,
                fecha_anulacion,
                motivo_anulacion
        `, [
            motivo,
            req.session.usuario.id_usuario,
            idVenta
        ]);

        await client.query('COMMIT');

        res.json({
            mensaje: 'Venta anulada y stock devuelto',
            venta: {
                ...resultado.rows[0],
                anulada_por: req.session.usuario.nombre
            }
        });

    } catch (error) {

        await client.query('ROLLBACK');

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al anular la venta'
        });

    } finally {

        client.release();

    }

});

app.get('/api/ventas/:id/detalle', requiereAutenticacion, async (req, res) => {

    

    const idVenta = Number(req.params.id);

    try {

        const resultado = await pool.query(`
            SELECT
                p.nombre AS producto,
                v.color,
                v.talla,
                d.cantidad,
                d.precio_unitario,
                d.descuento_porcentaje,
                d.descuento_monto,
                d.cantidad * d.precio_unitario AS bruto,
                d.cantidad * d.precio_unitario - d.descuento_monto AS subtotal
            FROM detalle_venta d
            JOIN variantes v
                ON d.id_variante = v.id_variante
            JOIN productos p
                ON v.id_producto = p.id_producto
            WHERE d.id_venta = $1
        `, [
            idVenta
        ]);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener detalle de venta'
        });

    }

});

app.get('/api/sucursales', requiereAutenticacion, async (req, res) => {

    try {

        const resultado = await pool.query(`
            SELECT
                id_sucursal,
                nombre
            FROM sucursales
            WHERE activo = TRUE
            ORDER BY nombre
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al obtener sucursales'
        });

    }

});

app.get('/api/reportes/vendedores', requiereAutenticacion, async (req, res) => {

    try {

        if (
            req.session.usuario.rol !==
            'administrador'
        ) {

            return res.json([
                {
                    id_usuario:
                        req.session.usuario.id_usuario,
                    nombre:
                        req.session.usuario.nombre
                }
            ]);

        }

        const resultado =
            await pool.query(`
                SELECT
                    id_usuario,
                    nombre
                FROM usuarios
                WHERE activo = TRUE
                ORDER BY nombre
            `);

        res.json(
            resultado.rows
        );

    } catch (error) {

        console.error(
            'Error al obtener usuarios para reportes:',
            error
        );

        res.status(500).json({
            mensaje:
                'Error al obtener usuarios para reportes'
        });

    }

});


app.get('/api/reportes', requiereAutenticacion, async (req, res) => {

    const {
        desde,
        hasta,
        id_sucursal,
        id_categoria,
        id_usuario
    } = req.query;

    try {

        const condiciones = [];
        const valores = [];
        
        // Las ventas anuladas no cuentan en los reportes
        condiciones.push(
            've.anulada = FALSE'
        );

        if (desde) {

            valores.push(desde);

            condiciones.push(
                `ve.fecha::date >= $${valores.length}`
            );

        }

        if (hasta) {

            valores.push(hasta);

            condiciones.push(
                `ve.fecha::date <= $${valores.length}`
            );

        }

        if (id_sucursal) {

            const idSucursal =
                Number(id_sucursal);

            if (
                !Number.isInteger(idSucursal) ||
                idSucursal <= 0
            ) {

                return res.status(400).json({
                    mensaje:
                        'La sucursal seleccionada no es válida'
                });

            }

            valores.push(
                idSucursal
            );

            condiciones.push(
                `ve.id_sucursal = $${valores.length}`
            );

        }

        if (id_categoria) {

            const idCategoria =
                Number(id_categoria);

            if (
                !Number.isInteger(idCategoria) ||
                idCategoria <= 0
            ) {

                return res.status(400).json({
                    mensaje:
                        'La categoría seleccionada no es válida'
                });

            }

            valores.push(
                idCategoria
            );

            condiciones.push(
                `p.id_categoria = $${valores.length}`
            );

        }

        if (
            req.session.usuario.rol ===
            'administrador'
        ) {

            if (id_usuario) {

                const idUsuario =
                    Number(id_usuario);

                if (
                    !Number.isInteger(idUsuario) ||
                    idUsuario <= 0
                ) {

                    return res.status(400).json({
                        mensaje:
                            'El usuario seleccionado no es válido'
                    });

                }

                valores.push(
                    idUsuario
                );

                condiciones.push(
                    `ve.id_usuario = $${valores.length}`
                );

            }

        } else {

            valores.push(
                req.session.usuario.id_usuario
            );

            condiciones.push(
                `ve.id_usuario = $${valores.length}`
            );

        }

        const where =
            condiciones.length > 0
                ? `WHERE ${condiciones.join(' AND ')}`
                : '';

        // Lo cobrado por cada prenda = (cantidad x precio - su descuento)
        // x la parte del descuento general que le toca a la prenda.
        // Parte del descuento de la venta que le toca a cada producto:
        // así los montos suman lo cobrado aunque se filtre por categoría.
        const FACTOR_DESCUENTO = `(CASE WHEN ve.subtotal > 0 THEN ve.total / ve.subtotal ELSE 1 END)`;

        const desdeTablas = `
            FROM detalle_venta d

            JOIN ventas ve
                ON d.id_venta = ve.id_venta

            JOIN variantes va
                ON d.id_variante = va.id_variante

            JOIN productos p
                ON va.id_producto = p.id_producto

            JOIN categorias c
                ON p.id_categoria = c.id_categoria

            JOIN sucursales s
                ON ve.id_sucursal = s.id_sucursal

            JOIN usuarios u
                ON ve.id_usuario = u.id_usuario

            LEFT JOIN clientes cl
                ON ve.id_cliente = cl.id_cliente
        `;

                const resumen =
            await pool.query(`
                SELECT
                    COALESCE(
                        SUM(
                            (d.cantidad * d.precio_unitario - d.descuento_monto) *
                            ${FACTOR_DESCUENTO}
                        ),
                        0
                    ) AS total,

                    COUNT(
                        DISTINCT ve.id_venta
                    ) AS ventas,

                    COALESCE(
                        SUM(d.cantidad),
                        0
                    ) AS unidades,

                    COALESCE(
                        SUM(
                            (d.cantidad * d.precio_unitario - d.descuento_monto) *
                            ${FACTOR_DESCUENTO}
                        ) FILTER (
                            WHERE ve.estado_pago = 'Pendiente'
                        ),
                        0
                    ) AS por_cobrar

                ${desdeTablas}

                ${where}
            `, valores);

        const ventasPorDia =
            await pool.query(`
                SELECT
                    ve.fecha::date AS fecha,

                    SUM(
                        (d.cantidad * d.precio_unitario - d.descuento_monto) *
                        ${FACTOR_DESCUENTO}
                    ) AS total

                ${desdeTablas}

                ${where}

                GROUP BY
                    ve.fecha::date

                ORDER BY
                    ve.fecha::date
            `, valores);

        const productosMasVendidos =
            await pool.query(`
                SELECT
                    p.nombre AS producto,

                    SUM(
                        d.cantidad
                    ) AS cantidad

                ${desdeTablas}

                ${where}

                GROUP BY
                    p.id_producto,
                    p.nombre

                ORDER BY
                    cantidad DESC

                LIMIT 5
            `, valores);

        const detalle =
            await pool.query(`
                SELECT
                    ve.id_venta,
                    ve.fecha,

                    COALESCE(
                        cl.nombre,
                        'Sin cliente'
                    ) AS cliente,

                    s.nombre AS sucursal,
                    u.nombre AS vendedor,
                    ve.canal,
                    c.nombre AS categoria,
                    p.nombre AS producto,
                    va.color,
                    va.talla,
                    d.cantidad,
                    d.precio_unitario,

                    ROUND(
                        (d.cantidad * d.precio_unitario - d.descuento_monto) *
                        ${FACTOR_DESCUENTO}
                    ) AS subtotal

                ${desdeTablas}

                ${where}

                ORDER BY
                    ve.fecha DESC,
                    ve.id_venta DESC

                LIMIT 500
            `, valores);

        const condicionesStock = [];
        const valoresStock = [];

        if (id_sucursal) {

            valoresStock.push(
                Number(id_sucursal)
            );

            condicionesStock.push(
                `i.id_sucursal = $${valoresStock.length}`
            );

        }

        if (id_categoria) {

            valoresStock.push(
                Number(id_categoria)
            );

            condicionesStock.push(
                `p.id_categoria = $${valoresStock.length}`
            );

        }

        condicionesStock.push(
            'i.stock_minimo IS NOT NULL'
        );

        condicionesStock.push(
            'i.stock_actual <= i.stock_minimo'
        );

        const whereStock =
            `WHERE ${condicionesStock.join(' AND ')}`;

        const stockCritico =
            await pool.query(`
                SELECT
                    p.nombre AS producto,
                    va.color,
                    va.talla,
                    s.nombre AS sucursal,
                    i.stock_actual,
                    i.stock_minimo

                FROM inventario i

                JOIN variantes va
                    ON i.id_variante = va.id_variante

                JOIN productos p
                    ON va.id_producto = p.id_producto

                JOIN sucursales s
                    ON i.id_sucursal = s.id_sucursal

                ${whereStock}

                ORDER BY
                    i.stock_actual ASC,
                    p.nombre,
                    va.color,
                    va.talla
            `, valoresStock);

        const total =
            Number(
                resumen.rows[0].total
            );

        const cantidadVentas =
            Number(
                resumen.rows[0].ventas
            );

        const unidades =
            Number(
                resumen.rows[0].unidades
            );

        const ticketPromedio =
            cantidadVentas > 0
                ? total / cantidadVentas
                : 0;

                
        const totalPorCobrar =
            Number(
                resumen.rows[0].por_cobrar
            );

        const totalCobrado =
            total - totalPorCobrar;

        res.json({

            resumen: {
                total,
                cantidadVentas,
                unidades,
                ticketPromedio,
                totalCobrado,
                totalPorCobrar,
                cantidadStockCritico:
                    stockCritico.rows.length
            },

            ventasPorDia:
                ventasPorDia.rows,

            productosMasVendidos:
                productosMasVendidos.rows,

            detalle:
                detalle.rows,

            stockCritico:
                stockCritico.rows

        });

    } catch (error) {

        console.error(
            'Error al generar reporte:',
            error
        );

        res.status(500).json({
            mensaje:
                'Error al generar reporte'
        });

    }

});


// Inicia el servidor
app.listen(PORT, () => {

    console.log(
        `Servidor ejecutándose en http://localhost:${PORT}`
    );

});