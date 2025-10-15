import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ListResponseModel } from '../responseModels/ListResponseModule';
import { Observable } from 'rxjs';
import { ResponseModel } from '../responseModels/responseModel';
import { RentalModel } from '../models/rentalModel';
import { Rental } from '../models/rental';
@Injectable({
  providedIn: 'root'
})
export class RentalService {

  private apiUrl = "https://localhost:44348/rentals";
  constructor(private httpClient: HttpClient) { }

  getAll(): Observable<ListResponseModel<Rental>> {
    return this.httpClient.get<ListResponseModel<Rental>>(this.apiUrl + "/getall");
  }

  delete(rental: Rental): Observable<ResponseModel> {
    let newPath = this.apiUrl + "/delete"
    return this.httpClient.post<ResponseModel>(newPath, rental);
  }

  add(rental: Rental): Observable<ResponseModel> {

    let newPath = this.apiUrl + "/add";
    return this.httpClient.post<ResponseModel>(newPath, rental);
  }

  update(rental: Rental): Observable<ResponseModel> {
    let newPath = this.apiUrl + "/update";
    return this.httpClient.post<ResponseModel>(newPath, rental);
  }

  getAllDetails() {
    return this.httpClient.get<ListResponseModel<RentalModel>>(this.apiUrl + "/getrentaldetails");

  }
}
