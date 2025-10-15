import { Pipe, PipeTransform } from '@angular/core';
import { Vehicule } from '../models/vehicule';
import { Modele } from '../models/modele';

@Pipe({
  name: 'filterPipe'
})
export class FilterPipePipe implements PipeTransform {

  transform(value: Vehicule[], filterText: string): Vehicule[] {
    filterText = filterText ? filterText.toString().toLocaleLowerCase() : '';
    return filterText ? value.filter((c: Vehicule) => {
      // Handle modele which can be string or Modele object
      const modeleName = typeof c.modele === 'string' 
        ? c.modele 
        : (c.modele as Modele)?.nom || '';
      
      return modeleName.toLocaleLowerCase().indexOf(filterText) !== -1 ||
        c.matricule?.toString().toLocaleLowerCase().indexOf(filterText) !== -1;
    }) : value;
  }

}
