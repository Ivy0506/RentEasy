import { Component, Input, Output, EventEmitter } from "@angular/core"
import { CommonModule } from "@angular/common"
import { FormsModule } from "@angular/forms"

@Component({
    selector: "app-modal",
    standalone: true,
    imports: [CommonModule, FormsModule],
    template: `
    <div class="modal" [class.show]="show" [style.display]="show ? 'block' : 'none'">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">{{ title }}</h5>
            <button type="button" class="btn-close" (click)="onClose()"></button>
          </div>
          <div class="modal-body">
            <ng-content></ng-content>
          </div>
        </div>
      </div>
    </div>
  `,
    styles: [`
    .modal {
      background-color: rgba(0, 0, 0, 0.5);
    }
    .modal.show {
      display: block;
    }
  `]
})
export class ModalComponent {
    @Input() show = false
    @Input() title = ""
    @Output() close = new EventEmitter<void>()

    onClose() {
        this.close.emit()
    }
} 