import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CoInformation } from './entities/co-information.entity';
import { CreateCoInformationDto } from './dto/create-co-information.dto';
import { UpdateCoInformationDto } from './dto/update-co-information.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';

@Injectable()
export class CoInformationService {
  constructor(
    @InjectRepository(CoInformation)
    private readonly coInformationRepository: Repository<CoInformation>,
  ) { }

  async findById(id: number): Promise<CoInformation> {
    const row = await this.coInformationRepository.findOneBy({ id });
    if (!row) throw new NotFoundException(Messages.CO_INFORMATION_NOT_FOUND);
    return row;
  }

  async create(createCoInformationDto: CreateCoInformationDto): Promise<{ statusCode: number; message: string; data: CoInformation }> {
    const created = this.coInformationRepository.create(createCoInformationDto);
    const saved = await this.coInformationRepository.save(created);
    return formatResponse(HttpStatus.CREATED, Messages.CO_INFORMATION_CREATED, saved);
  }

  async findAll(): Promise<{ statusCode: number; message: string; data: CoInformation[] }> {
    const rows = await this.coInformationRepository.find();
    return formatResponse(HttpStatus.OK, Messages.CO_INFORMATION_RETRIEVED, rows);
  }

  async findOne(id: number): Promise<{ statusCode: number; message: string; data: CoInformation }> {
    const row = await this.coInformationRepository.findOneBy({ id });
    if (!row) {
      throw new NotFoundException(`${Messages.CO_INFORMATION_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.CO_INFORMATION_RETRIEVED, row);
  }

  async update(id: number, updateCoInformationDto: UpdateCoInformationDto): Promise<{ statusCode: number; message: string; data: CoInformation }> {
    const existing = await this.coInformationRepository.findOneBy({ id });
    if (!existing) {
      throw new NotFoundException(`${Messages.CO_INFORMATION_NOT_FOUND} id: ${id}`);
    }
    const updatedAboutUs = await this.coInformationRepository.save({
      ...existing,
      ...updateCoInformationDto,
    });
    return formatResponse(HttpStatus.OK, Messages.CO_INFORMATION_UPDATED, updatedAboutUs);
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const result = await this.coInformationRepository.delete(id);
    if (!result.affected) {
      throw new NotFoundException(`${Messages.CO_INFORMATION_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.CO_INFORMATION_DELETED, null);
  }
}
