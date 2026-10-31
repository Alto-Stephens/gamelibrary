import { useState } from "react";
import toast from "react-hot-toast";
import "./ContactForm.css";

const WEB3FORMS_ACCESS_KEY = "e07b266d-b085-4e3e-bde5-13f3ca4a7599";

export default function ContactForm() {
  const [isSending, setIsSending] = useState(false);
  const [status, setStatus] = useState(null);

  const submitMessage = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    if (formData.get("botcheck")) {
      setStatus({
        type: "error",
        message: "We could not verify this submission. Please try again.",
      });
      return;
    }

    formData.set("access_key", WEB3FORMS_ACCESS_KEY);
    setIsSending(true);
    setStatus({ type: "pending", message: "Sending your message..." });

    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Your message could not be sent. Please try again.");
      }

      form.reset();
      setStatus({ type: "success", message: "Message sent! Thanks for getting in touch." });
      toast.success("Message sent! Thanks for getting in touch.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong. Please try again.";
      setStatus({ type: "error", message });
      toast.error(message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form className="contact-form" onSubmit={submitMessage} aria-busy={isSending}>
      <input type="hidden" name="subject" value="Midnight Arcade website message" />
      <input type="checkbox" name="botcheck" className="contact-form__honeypot" tabIndex="-1" autoComplete="off" aria-hidden="true" />
      <div className="contact-form__fields">
        <label className="contact-form__field">
          <span>Name</span>
          <input name="name" type="text" autoComplete="name" maxLength="100" required />
        </label>
        <label className="contact-form__field">
          <span>Email</span>
          <input name="email" type="email" autoComplete="email" maxLength="254" required />
        </label>
        <label className="contact-form__field contact-form__field--message">
          <span>Message</span>
          <textarea name="message" rows="5" maxLength="2000" required />
        </label>
      </div>
      <div className="contact-form__footer">
        <button className="contact-form__submit" type="submit" disabled={isSending}>
          {isSending ? "SENDING..." : "SEND MESSAGE"}
        </button>
        <p
          className={`contact-form__status${status ? ` contact-form__status--${status.type}` : ""}`}
          role="status"
          aria-live="polite"
        >
          {status?.message}
        </p>
      </div>
    </form>
  );
}
