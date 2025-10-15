import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';

export function IsValidVehicleDoors(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isValidVehicleDoors',
      target: object.constructor,
      propertyName: propertyName,
      options: {
        message: (args: ValidationArguments) => {
          const vehicleType = (args.object as any).type;
          if (vehicleType === 'moto') {
            return 'Une moto ne peut pas avoir plus d\'une porte';
          }
          return 'Une voiture doit avoir au moins 2 portes';
        },
        ...validationOptions,
      },
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (typeof value !== 'number') return false;
          
          const vehicleType = (args.object as any).type;
          
          if (vehicleType === 'moto') {
            // Moto can have 0 or 1 door
            return value >= 0 && value <= 1;
          } else {
            // Other vehicles must have at least 2 doors
            return value >= 2;
          }
        },
      },
    });
  };
} 