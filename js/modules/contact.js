const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setFieldError(input, errorEl, message) {
  if (!input || !errorEl) return;
  if (message) {
    input.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
  } else {
    input.removeAttribute('aria-invalid');
    errorEl.textContent = '';
  }
}

function formatSummary({ name, email, phone, message }) {
  const lines = [
    `Nama: ${name || '-'}`,
    `Email: ${email}`,
    phone ? `Telepon: ${phone}` : null,
    '',
    'Pesan:',
    message,
  ].filter((line) => line !== null);
  return lines.join('\n');
}

export function initContactForm(config = {}) {
  const form = document.getElementById('contactForm');
  const feedback = document.getElementById('formFeedback');
  if (!form || !feedback) return;

  const nameInput = document.getElementById('nameInput');
  const emailInput = document.getElementById('emailInput');
  const phoneInput = document.getElementById('phoneInput');
  const messageInput = document.getElementById('messageInput');
  const emailError = document.getElementById('emailError');
  const messageError = document.getElementById('messageError');
  const submitBtn = form.querySelector('button[type="submit"]');

  const showFeedback = (variant, text, actions = []) => {
    feedback.hidden = false;
    feedback.className = `form-feedback form-feedback--${variant}`;
    feedback.setAttribute('role', variant === 'error' ? 'alert' : 'status');

    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    feedback.replaceChildren(paragraph);

    if (actions.length > 0) {
      const actionWrap = document.createElement('div');
      actionWrap.className = 'feedback-actions';
      actions.forEach((el) => actionWrap.appendChild(el));
      feedback.appendChild(actionWrap);
    }
  };

  emailInput?.addEventListener('input', () => setFieldError(emailInput, emailError, ''));
  messageInput?.addEventListener('input', () => setFieldError(messageInput, messageError, ''));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const payload = {
      name: nameInput?.value.trim() || '',
      email: emailInput?.value.trim() || '',
      phone: phoneInput?.value.trim() || '',
      message: messageInput?.value.trim() || '',
    };

    let hasError = false;

    if (!payload.email || !EMAIL_PATTERN.test(payload.email)) {
      setFieldError(emailInput, emailError, 'Cek lagi format email Anda.');
      hasError = true;
    } else {
      setFieldError(emailInput, emailError, '');
    }

    if (!payload.message) {
      setFieldError(messageInput, messageError, 'Tulis pesan singkat terlebih dahulu.');
      hasError = true;
    } else {
      setFieldError(messageInput, messageError, '');
    }

    if (hasError) {
      showFeedback('error', 'Masih ada kolom yang perlu dilengkapi di atas.');
      return;
    }

    if (config.formEndpoint) {
      try {
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Mengirim pesan...';
        }

        const response = await fetch(config.formEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });

        if (!response.ok) throw new Error('Request failed');

        showFeedback(
          'success',
          `Terima kasih ${payload.name || 'sudah menghubungi'}. Pesan Anda berhasil dikirim.`
        );
        form.reset();
      } catch {
        showFeedback(
          'error',
          'Pengiriman gagal karena kendala jaringan. Silakan coba lagi atau hubungi langsung lewat LinkedIn.'
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Buat Ringkasan Pesan';
        }
      }
      return;
    }

    // Honest static-site fallback: prepares a copyable summary and direct LinkedIn link
    const formatted = formatSummary(payload);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn--secondary';
    copyBtn.textContent = 'Salin Ringkasan Pesan';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(formatted);
        copyBtn.textContent = 'Tersalin ke Clipboard';
      } catch {
        copyBtn.textContent = 'Salin manual gagal';
      }
    });

    const directLink = document.createElement('a');
    directLink.className = 'btn btn--primary';
    directLink.href = config.fallbackChannelUrl || 'https://www.linkedin.com/in/paskal-arvito-weni';
    directLink.target = '_blank';
    directLink.rel = 'noopener noreferrer';
    directLink.textContent = `Kirim via ${config.fallbackChannelName || 'LinkedIn'}`;

    showFeedback(
      'success',
      'Ringkasan pesan sudah siap. Klik salin di bawah, lalu tempelkan langsung saat menghubungi saya lewat LinkedIn.',
      [copyBtn, directLink]
    );
    form.reset();
  });
}
