import { Test, TestingModule } from '@nestjs/testing';
import { ReglementController } from './reglement.controller';

describe('ReglementController', () => {
  let controller: ReglementController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReglementController],
    }).compile();

    controller = module.get<ReglementController>(ReglementController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
