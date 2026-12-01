import { useEffect, useRef, useState } from "react";
import "./GamesCatalog.css";

const apiUrl = "https://midnightarcade-backend.onrender.com/api/games";
const imageRoot = "https://alto-stephens.github.io/csce242/projects/part7/images";
const categories = ["MAZE", "SHOOTER", "PLATFORMER", "FIGHTING", "RACING"];
const fields = [
  { name: "name", label: "Game title", minLength: 2, maxLength: 50 },
  { name: "image", label: "Image filename or URL", minLength: 1, maxLength: 250 },
  { name: "alt", label: "Image description", minLength: 5, maxLength: 120 },
  { name: "description", label: "Game details", minLength: 10, maxLength: 300 },
  { name: "developer", label: "Developer", minLength: 2, maxLength: 50 },
];

function getImageUrl(image) {
  return /^https?:\/\//i.test(image)
    ? image
    : `${imageRoot}/${encodeURIComponent(image)}`;
}

function validateGame(game) {
  const errors = {};

  fields.forEach(({ name, label, minLength, maxLength }) => {
    if (game[name].length < minLength || game[name].length > maxLength) {
      errors[name] = `${label} must be ${minLength}-${maxLength} characters.`;
    }
  });

  if (!categories.includes(game.category)) {
    errors.category = "Choose one of the listed game categories.";
  }

  if (
    !Number.isInteger(game.year) ||
    game.year < 1970 ||
    game.year > new Date().getFullYear()
  ) {
    errors.year = `Enter a whole year from 1970 to ${new Date().getFullYear()}.`;
  }

  return errors;
}

function normalizeGame(formValues) {
  return {
    ...formValues,
    name: formValues.name.trim(),
    image: formValues.image.trim(),
    alt: formValues.alt.trim(),
    description: formValues.description.trim(),
    developer: formValues.developer.trim(),
    year: Number(formValues.year),
  };
}

function GameFields({ values, fieldErrors, onChange, prefix }) {
  const fieldLabels = {
    category: "Category",
    year: "Release year",
  };

  function renderField(name) {
    const field = fields.find((item) => item.name === name);
    const label = field ? field.label : fieldLabels[name];
    const id = `${prefix}-${name}`;
    const errorId = `${prefix}-error-${name}`;
    const error = fieldErrors[name];
    let control;

    if (name === "category") {
      control = (
        <select id={id} name={name} value={values[name]} onChange={onChange} required>
          {categories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      );
    } else if (name === "description") {
      control = (
        <textarea
          id={id}
          name={name}
          value={values[name]}
          onChange={onChange}
          maxLength="300"
          rows="3"
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
      );
    } else {
      control = (
        <input
          id={id}
          name={name}
          type={name === "year" ? "number" : "text"}
          value={values[name]}
          onChange={onChange}
          maxLength={name === "image" ? 250 : field?.maxLength}
          min={name === "year" ? 1970 : undefined}
          max={name === "year" ? new Date().getFullYear() : undefined}
          step={name === "year" ? 1 : undefined}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
      );
    }

    return (
      <label className={`catalog-field catalog-field--${name}`} htmlFor={id} key={name}>
        <span>{label}</span>
        {control}
        {error && (
          <span className="catalog-field-error" id={errorId}>
            {error}
          </span>
        )}
      </label>
    );
  }

  return (
    <>
      <div className="catalog-field-row">
        {renderField("name")}
        {renderField("image")}
      </div>
      {renderField("alt")}
      {renderField("description")}
      <div className="catalog-field-row">
        {renderField("category")}
        {renderField("year")}
      </div>
      {renderField("developer")}
    </>
  );
}

export default function GamesCatalog() {
  const [games, setGames] = useState([]);
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [selectedGame, setSelectedGame] = useState(null);
  const [formValues, setFormValues] = useState({
    name: "",
    image: "",
    alt: "",
    description: "",
    category: "MAZE",
    year: "",
    developer: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [editValues, setEditValues] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [status, setStatus] = useState({
    type: "loading",
    message: "Loading the arcade collection...",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const detailsDialog = useRef(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadGames() {
      try {
        const response = await fetch(apiUrl, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`The arcade server returned ${response.status}.`);
        }

        const data = await response.json();
        if (!Array.isArray(data)) {
          throw new Error("The arcade server returned an invalid game list.");
        }

        setGames(data);
        setStatus({
          type: "success",
          message: `${data.length} games loaded from the arcade server.`,
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          setStatus({
            type: "error",
            message: error.message || "The game list could not be loaded.",
          });
        }
      }
    }

    loadGames();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const dialog = detailsDialog.current;
    if (!dialog) return;

    if (selectedGame && !dialog.open) {
      dialog.showModal();
    } else if (!selectedGame && dialog.open) {
      dialog.close();
    }
  }, [selectedGame]);

  const visibleGames =
    activeCategory === "ALL"
      ? games
      : games.filter((game) => game.category === activeCategory);

  function updateField(event) {
    const { name, value } = event.target;
    setFormValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
    setStatus((current) =>
      current.type === "error" || current.type === "success"
        ? { type: "idle", message: "" }
        : current,
    );
  }

  function updateEditField(event) {
    const { name, value } = event.target;
    setEditValues((current) => ({ ...current, [name]: value }));
    setEditErrors((current) => ({ ...current, [name]: "" }));
    setStatus({ type: "idle", message: "" });
  }

  function startEditing() {
    setEditValues({
      name: selectedGame.name,
      image: selectedGame.image,
      alt: selectedGame.alt,
      description: selectedGame.description,
      category: selectedGame.category,
      year: String(selectedGame.year),
      developer: selectedGame.developer,
    });
    setEditErrors({});
    setIsEditing(true);
    setStatus({ type: "idle", message: "" });
  }

  async function submitEdit(event) {
    event.preventDefault();
    const game = normalizeGame(editValues);
    const errors = validateGame(game);
    setEditErrors(errors);

    if (Object.keys(errors).length > 0) {
      setStatus({
        type: "error",
        message: "Check the highlighted fields before saving this game.",
      });
      return;
    }

    setIsMutating(true);
    setStatus({ type: "idle", message: "" });

    try {
      const response = await fetch(`${apiUrl}/${selectedGame.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(game),
      });
      const result = await response.json();

      if (!response.ok || !result.success || !result.game) {
        const message = result.details?.join(" ") || result.error;
        throw new Error(message || `The arcade server returned ${response.status}.`);
      }

      setGames((currentGames) =>
        currentGames.map((currentGame) =>
          currentGame.id === result.game.id ? result.game : currentGame,
        ),
      );
      setSelectedGame(result.game);
      setActiveCategory("ALL");
      setIsEditing(false);
      setEditValues(null);
      setEditErrors({});
      setStatus({
        type: "success",
        message: `${result.game.name} has been updated.`,
      });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "The game could not be updated.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function deleteGame() {
    setIsMutating(true);
    setStatus({ type: "idle", message: "" });

    try {
      const response = await fetch(`${apiUrl}/${selectedGame.id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || `The arcade server returned ${response.status}.`);
      }

      setGames((currentGames) =>
        currentGames.filter((game) => game.id !== selectedGame.id),
      );
      setSelectedGame(null);
      setIsEditing(false);
      setEditValues(null);
      setStatus({
        type: "success",
        message: `${selectedGame.name} has been deleted.`,
      });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "The game could not be deleted.",
      });
    } finally {
      setIsMutating(false);
    }
  }

  async function submitGame(event) {
    event.preventDefault();
    const game = normalizeGame(formValues);
    const errors = validateGame(game);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setStatus({
        type: "error",
        message: "Check the highlighted fields before adding this game.",
      });
      return;
    }

    setIsSubmitting(true);
    setStatus({ type: "idle", message: "" });

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(game),
      });
      const result = await response.json();

      if (!response.ok || !result.success || !result.game) {
        const message = result.details?.join(" ") || result.error;
        throw new Error(message || `The arcade server returned ${response.status}.`);
      }

      setGames((currentGames) => [...currentGames, result.game]);
      setActiveCategory("ALL");
      setFormValues({
        name: "",
        image: "",
        alt: "",
        description: "",
        category: "MAZE",
        year: "",
        developer: "",
      });
      setFieldErrors({});
      setStatus({
        type: "success",
        message: `${result.game.name} has been added to the collection.`,
      });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "The game could not be added.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="games-catalog" id="arcade-catalog" aria-labelledby="catalog-title">
      <div className="catalog-heading">
        <div>
          <p className="catalog-eyebrow">THE COMMUNITY COLLECTION</p>
          <h2 id="catalog-title">ARCADE GAME CATALOG</h2>
        </div>
        <span className="catalog-total">{games.length} GAMES</span>
      </div>

      <p className={`catalog-status catalog-status--${status.type}`} role="status" aria-live="polite">
        {status.message}
      </p>

      <nav className="catalog-filters" aria-label="Filter games by category">
        {["ALL", ...categories].map((category) => (
          <button
            type="button"
            className={activeCategory === category ? "is-active" : ""}
            aria-pressed={activeCategory === category}
            key={category}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </nav>

      <div className="catalog-grid" aria-busy={status.type === "loading"}>
        {visibleGames.map((game) => (
          <button
            className="catalog-game"
            type="button"
            key={game.id}
            onClick={() => {
              setSelectedGame(game);
              setIsEditing(false);
              setStatus({ type: "idle", message: "" });
            }}
            aria-label={`View details for ${game.name}`}
          >
            <img src={getImageUrl(game.image)} alt="" loading="lazy" />
            <span className="catalog-game__body">
              <span className="catalog-game__category">{game.category}</span>
              <strong>{game.name}</strong>
              <span>{game.year} · {game.developer}</span>
              <span className="catalog-game__prompt">VIEW GAME DETAILS ↗</span>
            </span>
          </button>
        ))}
        {status.type === "success" && visibleGames.length === 0 && (
          <p className="catalog-empty">No games in this category yet.</p>
        )}
      </div>

      <section className="catalog-form-panel" aria-labelledby="add-game-title">
        <div className="catalog-form-intro">
          <p className="catalog-eyebrow">ADD TO THE HIGH-SCORE LIST</p>
          <h3 id="add-game-title">SHARE A CLASSIC</h3>
          <p>
            Submit a favorite and it will appear in the catalog as soon as the
            server accepts it.
          </p>
        </div>
        <form className="catalog-form" onSubmit={submitGame} noValidate>
          <GameFields
            values={formValues}
            fieldErrors={fieldErrors}
            onChange={updateField}
            prefix="game"
          />
          <button className="catalog-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "ADDING GAME..." : "ADD GAME TO THE ARCADE"}
          </button>
        </form>
      </section>

      <dialog
        className="game-details"
        ref={detailsDialog}
        aria-labelledby="game-details-title"
        onCancel={() => setSelectedGame(null)}
        onClose={() => {
          setSelectedGame(null);
          setIsEditing(false);
        }}
      >
        {selectedGame && (
          <>
            <button
              className="game-details__close"
              type="button"
              onClick={() => setSelectedGame(null)}
              aria-label="Close game details"
            >
              ×
            </button>
            {(status.type === "success" || status.type === "error") && (
              <p
                className={`dialog-status dialog-status--${status.type}`}
                role="status"
              >
                {status.message}
              </p>
            )}
            {isEditing ? (
              <>
                <p className="catalog-eyebrow">EDIT THE COLLECTION</p>
                <h2 id="game-details-title">EDIT GAME</h2>
                <form className="catalog-form game-edit-form" onSubmit={submitEdit} noValidate>
                  <GameFields
                    values={editValues}
                    fieldErrors={editErrors}
                    onChange={updateEditField}
                    prefix="edit"
                  />
                  <div className="game-details__actions">
                    <button className="catalog-submit" type="submit" disabled={isMutating}>
                      {isMutating ? "SAVING..." : "SAVE CHANGES"}
                    </button>
                    <button
                      className="game-action game-action--secondary"
                      type="button"
                      onClick={() => setIsEditing(false)}
                      disabled={isMutating}
                    >
                      CANCEL
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <img src={getImageUrl(selectedGame.image)} alt={selectedGame.alt} />
                <p className="catalog-eyebrow">
                  {selectedGame.category} · {selectedGame.year}
                </p>
                <h2 id="game-details-title">{selectedGame.name}</h2>
                <p>{selectedGame.description}</p>
                <dl>
                  <dt>Developer</dt>
                  <dd>{selectedGame.developer}</dd>
                </dl>
                <div className="game-details__actions">
                  <button
                    className="game-action"
                    type="button"
                    onClick={startEditing}
                    disabled={isMutating}
                  >
                    EDIT GAME
                  </button>
                  <button
                    className="game-action game-action--delete"
                    type="button"
                    onClick={deleteGame}
                    disabled={isMutating}
                  >
                    {isMutating ? "PLEASE WAIT..." : "DELETE GAME"}
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}
