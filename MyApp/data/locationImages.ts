type LocationPhoto = { source: number; caption: string };

const mainGate = { source: require('../tnu_images/cong_truoc.jpg'), caption: 'Cổng chính' };
const campusPhotos: LocationPhoto[] = [
  { source: require('../tnu_images/nha_dieu_hanh.jpg'), caption: 'Nhà điều hành' },
  mainGate,
];

export const locationImages: Partial<Record<number, LocationPhoto[]>> = {
  100: campusPhotos,
  2: [
    { source: require('../tnu_images/day_nha_2.jpg'), caption: 'Nhà số 2' },
    { source: require('../tnu_images/day_nha_2.1.jpg'), caption: 'Nhà số 2 · Góc nhìn khác' },
  ],
  5: [{ source: require('../tnu_images/day_nha_5.jpg'), caption: 'Nhà số 5' }],
  10: [mainGate],
  13: [{ source: require('../tnu_images/san_the_duc.jpg'), caption: 'Sân thể dục cạnh khu nhà thi đấu' }],
  15: [{ source: require('../tnu_images/nha_nong_lam.jpg'), caption: 'Nhà Nông Lâm' }],
  17: [{ source: require('../tnu_images/hoi_truong_400_cho.jpg'), caption: 'Hội trường 400 chỗ' }],
};

export const campusOverviewPhoto: LocationPhoto = {
  ...mainGate,
  caption: 'Ảnh khuôn viên · Cổng chính',
};
