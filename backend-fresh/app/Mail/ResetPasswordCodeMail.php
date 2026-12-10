<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class ResetPasswordCodeMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $code,
        public string $name
    ) {}

    public function build()
    {
        return $this->subject('Tu código para restablecer la contraseña — GIGSfy')
            ->view('emails.reset-password-code');
    }
}
