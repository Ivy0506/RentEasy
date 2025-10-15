import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';

export function IsTunisianPhone(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isTunisianPhone',
      target: object.constructor,
      propertyName: propertyName,
      options: {
        message: 'Le numéro de téléphone doit être composé de 8 chiffres et commencer par 2, 5, 9, 4 ou 7',
        ...validationOptions,
      },
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (typeof value !== 'string') return false;
          
          // Must be exactly 8 digits and start with valid prefix
          if (!/^[25947]\d{7}$/.test(value)) return false;
          
          return true;
        },
      },
    });
  };
} 