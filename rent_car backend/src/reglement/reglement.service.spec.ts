import { Test, TestingModule } from '@nestjs/testing';
import { ReglementService } from './reglement.service';

describe('ReglementService', () => {
  let service: ReglementService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ReglementService],
    }).compile();

    service = module.get<ReglementService>(ReglementService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
