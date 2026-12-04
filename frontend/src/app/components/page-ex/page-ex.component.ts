import { Component } from '@angular/core';

interface PageExItem {
  id: number;
  category: string;
  title: string;
  author: string;
  imageUrl: string;
  seeMoreText: string;
}

@Component({
  selector: 'app-page-ex',
  imports: [],
  templateUrl: './page-ex.html',
  styleUrl: './page-ex.scss'
})
export class PageExComponent {
  items: PageExItem[] = [
    {
      id: 1,
      category: 'Category',
      title: 'Keys to writing copy that actually converts and sells users',
      author: 'Author name',
      imageUrl: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=540&h=540&fit=crop',
      seeMoreText: 'See More ›'
    },
    {
      id: 2,
      category: 'Category',
      title: 'How to build a great product with a small team',
      author: 'Jane Smith',
      imageUrl: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=540&h=540&fit=crop',
      seeMoreText: 'See More ›'
    },
    {
      id: 3,
      category: 'Category',
      title: 'Design systems: scaling your UI consistently',
      author: 'John Doe',
      imageUrl: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=540&h=540&fit=crop',
      seeMoreText: 'See More ›'
    },
    {
      id: 4,
      category: 'Category',
      title: 'The future of remote work and collaboration tools',
      author: 'Alice Johnson',
      imageUrl: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=540&h=540&fit=crop',
      seeMoreText: 'See More ›'
    }
  ];

  constructor() {}
}
