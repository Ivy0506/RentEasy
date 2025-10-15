import { Directive, ElementRef, Input, OnInit } from '@angular/core';

@Directive({
  selector: '[countUp]',
  standalone: true
})
export class CountUpDirective implements OnInit {
  @Input('countUp') targetNumber: number = 0;
  private duration: number = 2000; // 2 seconds
  private frameDuration: number = 1000/60; // 60fps

  constructor(private el: ElementRef) {}

  ngOnInit() {
    const start = 0;
    const steps = this.duration / this.frameDuration;
    const increment = (this.targetNumber - start) / steps;
    let current = start;
    let frame = 0;

    const animate = () => {
      current += increment;
      frame++;
      
      this.el.nativeElement.textContent = Math.round(current).toLocaleString();
      
      if (frame < steps) {
        requestAnimationFrame(animate);
      } else {
        this.el.nativeElement.textContent = this.targetNumber.toLocaleString();
      }
    };

    // Start animation when element is in viewport
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          requestAnimationFrame(animate);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    observer.observe(this.el.nativeElement);
  }
} 