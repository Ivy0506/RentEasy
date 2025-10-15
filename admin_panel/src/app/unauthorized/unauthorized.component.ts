import { Component } from '@angular/core';

@Component({
  selector: 'app-unauthorized',
  template: `<div class="unauthorized"><h2>Accès refusé</h2><p>Vous n'avez pas la permission d'accéder à cette page.</p></div>`,
  styles: [`.unauthorized { text-align: center; margin-top: 4rem; color: #c00; }`]
})
export class UnauthorizedComponent {} 