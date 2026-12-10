<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
</head>
<body style="margin:0;padding:0;background:#f2faf6;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:480px;margin:0 auto;padding:32px 16px;">
        <div style="background:#ffffff;border-radius:16px;padding:32px;border:1px solid #d7ece2;">
            <h1 style="color:#285A48;font-size:22px;margin:0 0 16px;">Restablecer contraseña</h1>
            <p style="color:#333;font-size:15px;line-height:1.5;margin:0 0 8px;">Hola {{ $name }},</p>
            <p style="color:#333;font-size:15px;line-height:1.5;margin:0 0 24px;">
                Hemos recibido una solicitud para restablecer la contraseña de tu cuenta de GIGSfy.
                Introduce este código en la aplicación:
            </p>
            <div style="background:#B0E4CC;border-radius:12px;text-align:center;padding:20px;margin:0 0 24px;">
                <span style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#091413;">{{ $code }}</span>
            </div>
            <p style="color:#666;font-size:13px;line-height:1.5;margin:0 0 8px;">
                El código caduca en 60 minutos. Si no has solicitado este cambio, puedes ignorar este email:
                tu contraseña seguirá siendo la misma.
            </p>
        </div>
        <p style="color:#999;font-size:12px;text-align:center;margin-top:16px;">GIGSfy — Conectando artistas y salas</p>
    </div>
</body>
</html>
