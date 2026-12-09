import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { projects, type Project, type ProjectStatus } from "../data/projects";
import { SectionHeading } from "./Reveal";

type Filter = "todos" | ProjectStatus;

const filters: { id: Filter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "terminado", label: "Terminados" },
  { id: "en-obra", label: "En obra" },
];

const statusLabel: Record<ProjectStatus, string> = { terminado: "Terminado", "en-obra": "En obra" };

export function Projects() {
  const [filter, setFilter] = useState<Filter>("todos");
  const [openId, setOpenId] = useState<string | null>(null);
  const visible = projects.filter((project) => filter === "todos" || project.status === filter);

  return (
    <section id="proyectos" className="section section--light section--tight-top">
      <div className="container">
        <div className="projects-head">
          <SectionHeading
            eyebrow="Proyectos"
            title={
              <>
                Obra real, <span className="muted">sin filtros.</span>
              </>
            }
            text="Algunos de nuestros trabajos: techos acústicos, pladur, iluminación y acabados, terminados y en plena obra."
          />
          <LayoutGroup id="project-filters">
            <div className="segmented" role="tablist" aria-label="Filtrar proyectos">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === item.id}
                  className={filter === item.id ? "is-active" : ""}
                  onClick={() => setFilter(item.id)}
                >
                  {filter === item.id ? (
                    <motion.span layoutId="segmented-pill" className="segmented-pill" transition={{ duration: 0.3 }} />
                  ) : null}
                  <span className="segmented-label">{item.label}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
        </div>

        <motion.ul className="gallery" layout>
          <AnimatePresence mode="popLayout">
            {visible.map((project) => (
              <motion.li
                key={project.id}
                layout
                className={`gallery-item gallery-item--${project.shape}`}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                <button type="button" className="gallery-button" onClick={() => setOpenId(project.id)}>
                  <img
                    src={project.thumb}
                    alt={project.title}
                    width={project.width}
                    height={project.height}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className={`status status--${project.status}`}>{statusLabel[project.status]}</span>
                  <span className="gallery-caption">
                    <strong>{project.title}</strong>
                    <span>{project.detail}</span>
                  </span>
                  <span className="gallery-expand" aria-hidden="true">
                    <Expand size={16} />
                  </span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      </div>

      <AnimatePresence>
        {openId ? (
          <Lightbox items={visible} openId={openId} onChange={setOpenId} onClose={() => setOpenId(null)} />
        ) : null}
      </AnimatePresence>
    </section>
  );
}

interface LightboxProps {
  items: readonly Project[];
  openId: string;
  onChange: (id: string) => void;
  onClose: () => void;
}

function Lightbox({ items, openId, onChange, onClose }: LightboxProps) {
  const index = Math.max(0, items.findIndex((item) => item.id === openId));
  const project = items[index]!;
  const closeRef = useRef<HTMLButtonElement>(null);

  const go = useCallback(
    (step: number) => onChange(items[(index + step + items.length) % items.length]!.id),
    [index, items, onChange],
  );

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") go(1);
      if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  return (
    <motion.div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={project.title}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <button ref={closeRef} type="button" className="lightbox-close" onClick={onClose} aria-label="Cerrar">
        <X size={22} />
      </button>
      {items.length > 1 ? (
        <>
          <button
            type="button"
            className="lightbox-nav lightbox-nav--prev"
            aria-label="Foto anterior"
            onClick={(event) => {
              event.stopPropagation();
              go(-1);
            }}
          >
            <ChevronLeft size={26} />
          </button>
          <button
            type="button"
            className="lightbox-nav lightbox-nav--next"
            aria-label="Foto siguiente"
            onClick={(event) => {
              event.stopPropagation();
              go(1);
            }}
          >
            <ChevronRight size={26} />
          </button>
        </>
      ) : null}

      <AnimatePresence mode="wait">
        <motion.figure
          key={project.id}
          className="lightbox-figure"
          onClick={(event) => event.stopPropagation()}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.25 }}
        >
          <img src={project.src} alt={project.title} />
          <figcaption>
            <span className={`status status--${project.status}`}>{statusLabel[project.status]}</span>
            <strong>{project.title}</strong>
            <span>{project.detail}</span>
            <span className="lightbox-count">
              {index + 1} / {items.length}
            </span>
          </figcaption>
        </motion.figure>
      </AnimatePresence>
    </motion.div>
  );
}
