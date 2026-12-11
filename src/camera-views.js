const views = [
 [0,'Обзорная'],
 [4,'За плечом'],
 [8,'Сверху'],
 [9,'От первого лица']
];

export function nextCameraView(mode) {
 return views[(views.findIndex(([id])=>id===mode)+1)%views.length][0];
}

export function cameraViewName(mode) {
 return views.find(([id])=>id===mode)?.[1]??views[0][1];
}

export function cameraViewLabel(mode) {
 return '📷 Камера: '+cameraViewName(mode);
}
