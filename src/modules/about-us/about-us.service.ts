import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AboutUs } from './entities/about-us.entity';
import { CreateAboutUsDto } from './dto/create-about-us.dto';
import { UpdateAboutUsDto } from './dto/update-about-us.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';

@Injectable()
export class AboutUsService {
  constructor(
    @InjectRepository(AboutUs)
    private readonly aboutUsRepository: Repository<AboutUs>,
  ) { }

  async findById(id: number): Promise<AboutUs> {
    const aboutUs = await this.aboutUsRepository.findOneBy({ id });
    if (!aboutUs) throw new NotFoundException(Messages.ABOUT_US_NOT_FOUND);
    return aboutUs;
  }

  async create(
    createAboutUsDto: CreateAboutUsDto,
  ): Promise<{ statusCode: number; message: string; data: AboutUs }> {
    const created = this.aboutUsRepository.create(createAboutUsDto);
    const saved = await this.aboutUsRepository.save(created);
    return formatResponse(HttpStatus.CREATED, Messages.ABOUT_US_CREATED, saved);
  }

  async findAll(): Promise<{
    statusCode: number;
    message: string;
    data: AboutUs[];
  }> {
    const rows = await this.aboutUsRepository.find();
    return formatResponse(HttpStatus.OK, Messages.ABOUT_US_RETRIEVED, rows);
  }

  async findOne(
    id: number,
  ): Promise<{ statusCode: number; message: string; data: AboutUs }> {
    const aboutUs = await this.aboutUsRepository.findOneBy({ id });
    if (!aboutUs) {
      throw new NotFoundException(`${Messages.ABOUT_US_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.ABOUT_US_RETRIEVED, aboutUs);
  }

  async update(
    id: number,
    updateAboutUsDto: UpdateAboutUsDto,
  ): Promise<{ statusCode: number; message: string; data: AboutUs }> {
    const existing = await this.aboutUsRepository.findOneBy({ id });
    if (!existing) {
      throw new NotFoundException(`${Messages.ABOUT_US_NOT_FOUND} id: ${id}`);
    }
    const updatedAboutUs = await this.aboutUsRepository.save({
      ...existing,
      ...updateAboutUsDto,
    });

    return formatResponse(HttpStatus.OK, Messages.ABOUT_US_UPDATED, updatedAboutUs);
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const result = await this.aboutUsRepository.delete(id);
    if (!result.affected) {
      throw new NotFoundException(`${Messages.ABOUT_US_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.ABOUT_US_DELETED, null);
  }
}
