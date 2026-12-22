import { it, expect } from 'vitest';
import testUtils from 'vtk.js/Sources/Testing/testUtils';

import 'vtk.js/Sources/Rendering/Misc/RenderingAPIs';
import vtkRenderWindow from 'vtk.js/Sources/Rendering/Core/RenderWindow';
import vtkRenderer from 'vtk.js/Sources/Rendering/Core/Renderer';
import vtkRTAnalyticSource from 'vtk.js/Sources/Filters/Sources/RTAnalyticSource';
import vtkImageData from 'vtk.js/Sources/Common/DataModel/ImageData';
import vtkImageMapper from 'vtk.js/Sources/Rendering/Core/ImageMapper';
import vtkVolume from 'vtk.js/Sources/Rendering/Core/Volume';
import vtkVolumeMapper from 'vtk.js/Sources/Rendering/Core/VolumeMapper';
import vtkMapper from 'vtk.js/Sources/Rendering/Core/Mapper';
import vtkActor from 'vtk.js/Sources/Rendering/Core/Actor';
import vtkImageSlice from 'vtk.js/Sources/Rendering/Core/ImageSlice';
import vtkCellPicker from 'vtk.js/Sources/Rendering/Core/CellPicker';
import vtkPlane from 'vtk.js/Sources/Common/DataModel/Plane';
import vtkPolyData from 'vtk.js/Sources/Common/DataModel/PolyData';
import { areEquals } from 'vtk.js/Sources/Common/Core/Math';

const { SlicingMode } = vtkImageMapper;

it('Test vtkCellPicker image mapper', () => {
  // Create some control UI
  const gc = testUtils.createGarbageCollector();
  const container = document.querySelector('body');
  const renderWindowContainer = gc.registerDOMElement(
    document.createElement('div')
  );
  container.appendChild(renderWindowContainer);

  // create what we will view
  const renderWindow = gc.registerResource(vtkRenderWindow.newInstance());
  const renderer = gc.registerResource(vtkRenderer.newInstance());
  renderWindow.addRenderer(renderer);

  // create what we will view
  const rtSource = vtkRTAnalyticSource.newInstance();
  rtSource.setWholeExtent(0, 200, 0, 200, 0, 200);
  rtSource.setCenter(100, 100, 100);
  rtSource.setStandardDeviation(0.3);

  const mapper = gc.registerResource(vtkImageMapper.newInstance());
  mapper.setInputConnection(rtSource.getOutputPort());
  mapper.setSlicingMode(SlicingMode.K);
  mapper.setSlice(12);

  const actor = gc.registerResource(vtkImageSlice.newInstance());
  actor.getProperty().setColorWindow(100);
  actor.getProperty().setColorLevel(50);
  actor.setMapper(mapper);

  renderer.addActor(actor);

  // now create something to view it, in this case webgl
  const glwindow = gc.registerResource(renderWindow.newAPISpecificView());
  glwindow.setContainer(renderWindowContainer);
  renderWindow.addView(glwindow);
  glwindow.setSize(400, 400);

  renderWindow.render();

  // Test picker
  const picker = vtkCellPicker.newInstance();

  const p = [165, 176, 0];
  picker.pick(p, renderer);

  const actors = picker.getActors();
  expect(actors.length).toBe(1);
  expect(actors[0]).toBe(actor);

  const positions = picker.getPickedPositions();
  expect(positions.length).toBe(1);
  const xyz = positions[0];
  const expectedPosition = [64.33654020304944, 75.54505613923392, 12.0];
  expect(areEquals(xyz, expectedPosition)).toBeTruthy();

  const ijk = picker.getCellIJK();
  expect(ijk[0]).toBe(64);
  expect(ijk[1]).toBe(75);
  expect(ijk[2], 'Make sure the class definition exists').toBe(12);

  const plane = gc.registerResource(
    vtkPlane.newInstance({ origin: [0, 0, 11], normal: [0, 0, -1] })
  );
  mapper.addClippingPlane(plane);
  picker.pick(p, renderer);
  expect(picker.getActors()).toHaveLength(0);

  plane.setOrigin(0, 0, 13);
  picker.pick(p, renderer);
  expect(picker.getActors()).toEqual([actor]);

  plane.setNormal(0, 0, 1);
  picker.pick(p, renderer);
  expect(picker.getActors()).toHaveLength(0);

  gc.releaseResources();
});

it('Test vtkCellPicker on an image slice at an unclipped ray endpoint', () => {
  const gc = testUtils.createGarbageCollector();
  const renderWindow = gc.registerResource(vtkRenderWindow.newInstance());
  const renderer = gc.registerResource(vtkRenderer.newInstance());
  renderWindow.addRenderer(renderer);
  renderWindow.addView(gc.registerResource(renderWindow.newAPISpecificView()));

  const image = gc.registerResource(vtkImageData.newInstance());
  image.setDimensions(5, 5, 5);
  image.setSpacing(1, 1, 0.1);
  const mapper = gc.registerResource(vtkImageMapper.newInstance());
  mapper.setInputData(image);
  mapper.setSlicingMode(SlicingMode.K);
  mapper.setSlice(3);
  const actor = gc.registerResource(vtkImageSlice.newInstance());
  actor.setMapper(mapper);
  renderer.addActor(actor);
  renderer.resetCamera();

  const picker = gc.registerResource(vtkCellPicker.newInstance());
  const start = [2, 2, 0, 1];
  const end = [2, 2, 0.3, 1];
  picker.pick3DPoint(start, end, renderer);
  expect(picker.getActors()).toEqual([actor]);

  mapper.addClippingPlane(
    gc.registerResource(
      vtkPlane.newInstance({ origin: [0, 0, 0.1], normal: [0, 0, 1] })
    )
  );
  picker.pick3DPoint(end, start, renderer);
  expect(picker.getActors()).toEqual([actor]);

  gc.releaseResources();
});

it('Test vtkCellPicker instance', () => {
  expect(vtkCellPicker).toBeTruthy();
  const instance = vtkCellPicker.newInstance();
  expect(instance).toBeTruthy();
});

it('Test vtkCellPicker on triangles', () => {
  // Create some control UI
  const gc = testUtils.createGarbageCollector();
  const container = document.querySelector('body');
  const renderWindowContainer = gc.registerDOMElement(
    document.createElement('div')
  );
  container.appendChild(renderWindowContainer);

  // Setup window
  const renderWindow = gc.registerResource(vtkRenderWindow.newInstance());
  const renderer = gc.registerResource(vtkRenderer.newInstance());
  renderWindow.addRenderer(renderer);

  // Create what we will view
  const points = Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]);
  const polys = new Float32Array([3, 0, 1, 2, 3, 0, 2, 3]);
  const polyData = vtkPolyData.newInstance();
  polyData.getPoints().setData(points);
  polyData.getPolys().setData(polys);

  const mapper = gc.registerResource(vtkMapper.newInstance());
  mapper.setInputData(polyData);
  const actor = gc.registerResource(vtkActor.newInstance());
  actor.setMapper(mapper);

  renderer.addActor(actor);

  // now create something to view it, in this case webgl
  const glwindow = gc.registerResource(renderWindow.newAPISpecificView());
  glwindow.setContainer(renderWindowContainer);
  renderWindow.addView(glwindow);
  glwindow.setSize(400, 400);

  renderer.resetCamera();
  renderWindow.render();

  // Test picker
  const picker = vtkCellPicker.newInstance();

  const p = [125, 200, 0];
  picker.pick(p, renderer);

  const actors = picker.getActors();

  expect(actors.length).toBe(1);
  expect(actors[0]).toBe(actor);

  const positions = picker.getPickedPositions();
  expect(positions.length).toBe(1);
  const xyz = positions[0];
  const expectedPosition = [0.22548094716167097, 0.5, 0];
  expect(areEquals(xyz, expectedPosition)).toBeTruthy();

  gc.releaseResources();
});

it('Test vtkCellPicker on quads', () => {
  // Create some control UI
  const gc = testUtils.createGarbageCollector();
  const container = document.querySelector('body');
  const renderWindowContainer = gc.registerDOMElement(
    document.createElement('div')
  );
  container.appendChild(renderWindowContainer);

  // Setup window
  const renderWindow = gc.registerResource(vtkRenderWindow.newInstance());
  const renderer = gc.registerResource(vtkRenderer.newInstance());
  renderWindow.addRenderer(renderer);

  // Create what we will view
  const points = Float32Array.from([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]);
  const polys = new Float32Array([4, 0, 1, 2, 3]);
  const polyData = gc.registerResource(vtkPolyData.newInstance());
  polyData.getPoints().setData(points);
  polyData.getPolys().setData(polys);

  const mapper = gc.registerResource(vtkMapper.newInstance());
  mapper.setInputData(polyData);
  const actor = gc.registerResource(vtkActor.newInstance());
  actor.setMapper(mapper);

  renderer.addActor(actor);

  // now create something to view it, in this case webgl
  const glwindow = gc.registerResource(renderWindow.newAPISpecificView());
  glwindow.setContainer(renderWindowContainer);
  renderWindow.addView(glwindow);
  glwindow.setSize(400, 400);

  renderer.resetCamera();
  renderWindow.render();

  // Test picker
  const picker = vtkCellPicker.newInstance();

  const p = [125, 200, 0];
  picker.pick(p, renderer);
  const actors = picker.getActors();

  expect(actors.length).toBe(1);
  expect(actors[0]).toBe(actor);

  const positions = picker.getPickedPositions();
  expect(positions.length).toBe(1);
  const xyz = positions[0];
  const expectedPosition = [0.22548094716167097, 0.5, 0];
  expect(areEquals(xyz, expectedPosition)).toBeTruthy();

  gc.releaseResources();
});

it('Test vtkCellPicker with mapper clipping planes', () => {
  const gc = testUtils.createGarbageCollector();
  const renderWindow = gc.registerResource(vtkRenderWindow.newInstance());
  const renderer = gc.registerResource(vtkRenderer.newInstance());
  renderWindow.addRenderer(renderer);
  const view = gc.registerResource(renderWindow.newAPISpecificView());
  view.setSize(300, 300);
  renderWindow.addView(view);

  const polyData = gc.registerResource(vtkPolyData.newInstance());
  polyData
    .getPoints()
    .setData(
      Float32Array.from([
        -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1, -1, -1, 0, 1, -1, 0, 1, 1, 0,
        -1, 1, 0,
      ]),
      3
    );
  polyData.getPolys().setData(Uint32Array.from([4, 0, 1, 2, 3, 4, 4, 5, 6, 7]));
  const mapper = gc.registerResource(vtkMapper.newInstance());
  mapper.setInputData(polyData);
  const actor = gc.registerResource(vtkActor.newInstance());
  actor.setMapper(mapper);
  renderer.addActor(actor);
  renderer.resetCamera();

  const picker = gc.registerResource(vtkCellPicker.newInstance());
  const front = gc.registerResource(
    vtkPlane.newInstance({ origin: [0, 0, 0.5], normal: [0, 0, -1] })
  );
  mapper.addClippingPlane(front);
  picker.pick([150, 150, 0], renderer);
  expect(picker.getCellId()).toBe(1);
  expect(picker.getPickPosition()[2]).toBeCloseTo(0);

  const back = gc.registerResource(
    vtkPlane.newInstance({ origin: [0, 0, 0.25], normal: [0, 0, 1] })
  );
  mapper.addClippingPlane(back);
  picker.pick([150, 150, 0], renderer);
  expect(picker.getCellId()).toBe(-1);

  back.setOrigin(0, 0, 0);
  front.setOrigin(0, 0, 0);
  picker.pick([150, 150, 0], renderer);
  expect(picker.getCellId()).toBe(1);

  back.setOrigin(0, 0, 0.75);
  picker.pick([150, 150, 0], renderer);
  expect(picker.getCellId()).toBe(-1);

  actor.setScale(1, 1, 2);
  actor.setPosition(0, 0, 2);
  renderer.resetCamera();
  front.setOrigin(0, 0, 2);
  picker.pick([150, 150, 0], renderer);
  expect(picker.getCellId()).toBe(1);

  front.setOrigin(0, 0, -10);
  expect(
    vtkCellPicker.clipLineWithPlane(
      mapper,
      actor.getMatrix(),
      [0, 0, 2],
      [0, 0, -1]
    )
  ).toMatchObject({ intersect: 0 });
  picker.pick([150, 150, 0], renderer);
  expect(picker.getCellId()).toBe(-1);

  const lines = gc.registerResource(vtkPolyData.newInstance());
  lines.setPoints(polyData.getPoints());
  lines.getLines().setData(Uint32Array.from([4, 0, 2, 6, 4]));
  mapper.setInputData(lines);
  front.setOrigin(0, 0, 3);
  picker.pick([150, 150, 0], renderer);
  expect(picker.getPickedPositions()[0][2]).toBeCloseTo(2);

  gc.releaseResources();
});

it('Test vtkCellPicker at a volume clipping plane', () => {
  const gc = testUtils.createGarbageCollector();
  const renderWindow = gc.registerResource(vtkRenderWindow.newInstance());
  const renderer = gc.registerResource(vtkRenderer.newInstance());
  renderWindow.addRenderer(renderer);
  renderWindow.addView(gc.registerResource(renderWindow.newAPISpecificView()));

  const source = gc.registerResource(vtkRTAnalyticSource.newInstance());
  source.setWholeExtent(0, 4, 0, 4, 0, 4);
  const mapper = gc.registerResource(vtkVolumeMapper.newInstance());
  mapper.setInputConnection(source.getOutputPort());
  const volume = gc.registerResource(vtkVolume.newInstance());
  volume.setMapper(mapper);
  renderer.addVolume(volume);
  renderer.resetCamera();
  const plane = gc.registerResource(
    vtkPlane.newInstance({ origin: [0, 0, 2], normal: [0, 0, -1] })
  );
  mapper.addClippingPlane(plane);

  const picker = gc.registerResource(vtkCellPicker.newInstance());
  picker.setPickFromList(true);
  picker.addPickList(volume);
  picker.pick3DPoint([2, 2, 6, 1], [2, 2, -2, 1], renderer);
  expect(picker.getPickPosition()[2]).toBeCloseTo(2);

  plane.setOrigin(0, 0, 5);
  picker.pick3DPoint([2, 2, 6, 1], [2, 2, -2, 1], renderer);
  expect(picker.getPickedPositions()[0][2]).toBeCloseTo(3.5);

  gc.releaseResources();
});
