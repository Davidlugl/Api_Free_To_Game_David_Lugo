import { Link } from 'react-router-dom';
import AuthCard from '../components/AuthCard';
import { useAuthStore } from '../store/useAuthStore';

export default function Privacy() {
  const user = useAuthStore((state) => state.user);

  return (
    <AuthCard title="Privacidad" embedded={Boolean(user)}>
      <div className="legal-text">
        <p>Última actualización: 28 de diciembre de 2026.</p>

        <h2>Qué datos guardamos</h2>
        <ul>
          <li>Tu cuenta: nombre, email y contraseña. La contraseña se guarda cifrada y no podemos verla.</li>
          <li>Los juegos que marcas como favoritos.</li>
          <li>Los mensajes que envías desde Ayuda, con el nombre y el email que escribas, y sus respuestas.</li>
        </ul>

        <h2>Para qué los usamos</h2>
        <p>
          Para que puedas entrar en tu cuenta, ver tus favoritos y recibir respuesta a tus mensajes.
          No vendemos tus datos ni los usamos para publicidad.
        </p>

        <h2>Dónde se guardan</h2>
        <p>
          La página está alojada en Vercel y la base de datos en Neon. Los juegos y sus imágenes vienen
          de FreeToGame, y algunas imágenes se cargan desde otras páginas, que pueden recibir tu
          dirección IP al mostrarlas.
        </p>

        <h2>Uso de Google</h2>
        <p>
          Usamos la API de Gmail solo para que el administrador reciba en su correo los mensajes de
          Ayuda. El permiso es únicamente para enviar desde la cuenta del administrador: no leemos
          ningún correo ni pedimos acceso a tu cuenta de Google.
        </p>

        <h2>Tu sesión</h2>
        <p>
          Guardamos tu sesión en el navegador para que no tengas que entrar cada vez. Se borra al
          cerrar sesión.
        </p>

        <h2>Tus derechos</h2>
        <p>
          Puedes pedir ver, corregir o borrar tus datos escribiéndonos desde <Link to="/ayuda">Ayuda</Link>.
        </p>
      </div>

      <div className="signup-now">
        <Link to="/">← Volver</Link>
      </div>
    </AuthCard>
  );
}
