"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Layers3 } from "lucide-react";
import { useState, type TouchEvent } from "react";

const slides = [
  { src: "/flosser/01-internal-drawing.png", alt: "FLOSSER internal technical drawing" },
  { src: "/flosser/02-product-views.png", alt: "FLOSSER product views, closed and deployed" },
  { src: "/flosser/03-sectional-drawing.png", alt: "FLOSSER sectional engineering drawing" },
  { src: "/flosser/04-usage-and-assembly.png", alt: "FLOSSER usage stages and exploded assembly" },
  { src: "/flosser/05-cutaway-and-parts.png", alt: "FLOSSER internal cutaway and separated parts" },
  { src: "/flosser/06-open-shell-and-parts.png", alt: "FLOSSER open shell and parts for 3D printing" },
];

export function ProjectImageCarousel() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const slideCount = slides.length + 1;

  function showSlide(index: number) {
    setActiveSlide((index + slideCount) % slideCount);
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStart === null) return;
    const distance = event.changedTouches[0].clientX - touchStart;
    if (Math.abs(distance) > 45) showSlide(activeSlide + (distance < 0 ? 1 : -1));
    setTouchStart(null);
  }

  return (
    <div
      className="project-gallery"
      onTouchStart={(event) => setTouchStart(event.touches[0].clientX)}
      onTouchEnd={handleTouchEnd}
    >
      {activeSlide < slides.length ? (
        <Image
          src={slides[activeSlide].src}
          alt={slides[activeSlide].alt}
          fill
          priority={activeSlide === 0}
          sizes="(max-width: 720px) 100vw, 50vw"
          className="project-image"
        />
      ) : (
        <div className="project-concept-placeholder">
          <Layers3 size={34} strokeWidth={1.3} />
          <span>These are conceptual sketches</span>
        </div>
      )}
      <div className="project-gallery-controls" aria-label="Project image gallery controls">
        <button
          type="button"
          className="project-gallery-arrow"
          onClick={() => showSlide(activeSlide - 1)}
          aria-label="Show previous project image"
        >
          <ChevronLeft size={17} />
        </button>
        <div className="project-gallery-pagination">
          <span className="project-gallery-count" aria-live="polite">
            {String(activeSlide + 1).padStart(2, "0")} / {String(slideCount).padStart(2, "0")}
          </span>
          <div className="project-gallery-dots">
            {Array.from({ length: slideCount }, (_, index) => (
              <button
                type="button"
                key={index}
                className={`project-gallery-dot${index === activeSlide ? " is-active" : ""}`}
                onClick={() => showSlide(index)}
                aria-label={`Show project image ${index + 1}`}
                aria-current={index === activeSlide ? "true" : undefined}
              />
            ))}
          </div>
        </div>
        <button
          type="button"
          className="project-gallery-arrow"
          onClick={() => showSlide(activeSlide + 1)}
          aria-label="Show next project image"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
}
