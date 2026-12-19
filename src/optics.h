#pragma once
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdio>
#include <iostream>
#include <thread>
#include <vector>

struct Vec {
    float x, y, z;
    Vec operator+(Vec v) const { return {x+v.x, y+v.y, z+v.z}; }
    Vec operator-(Vec v) const { return {x-v.x, y-v.y, z-v.z}; }
    Vec operator*(float s) const { return {x*s, y*s, z*s}; }
    Vec operator*(Vec v) const { return {x*v.x, y*v.y, z*v.z}; }
    float dot(Vec v) const { return x*v.x + y*v.y + z*v.z; }
    Vec unit() const { return *this * (1/std::sqrt(dot(*this))); }
};
std::istream& operator>>(std::istream& in, Vec& v) { return in >> v.x >> v.y >> v.z; }
float square(float a) { return a*a; }
float sat(float f) { return std::clamp(f, 0.f, 1.f); }
float smooth(float a) { return sat(a)*sat(a)*(3-2*sat(a)); }
constexpr float tau = 6.2831853f;
constexpr Vec white{1,1,1};

unsigned char mapColor(float f) {
    return (unsigned char)(255*std::sqrt(sat((f*(2.51f*f+0.03f))/(f*(2.43f*f+0.59f)+0.14f))));
}

template<class Shader>
int renderFrame(int width, int heightPx, Vec origin, Vec forward, Vec right, Vec up, Shader shade) {
    std::vector<unsigned char> pixels(width*heightPx*4);
    std::atomic<int> next{0};
    auto render = [&]() {
        for (int y=next++; y<heightPx; y=next++) {
            for (int x=0; x<width; x++) {
                float u=(x+0.5f)/width-0.5f, v=(y+0.5f)/heightPx-0.5f;
                Vec d=(forward+right*u-up*v).unit();
                Vec color = shade(origin,d)*(1.1f-0.86f*(u*u+v*v));
                int k=(y*width+x)*4;
                pixels[k]=mapColor(color.x);
                pixels[k+1]=mapColor(color.y);
                pixels[k+2]=mapColor(color.z);
                pixels[k+3]=255;
            }
        }
    };
    std::vector<std::thread> workers;
    const int threads=std::clamp(int(std::thread::hardware_concurrency()),1,12);

    for (int id=0;id<threads;id++) workers.emplace_back(render);
    for (auto& thread: workers) thread.join();
    return std::fwrite(pixels.data(),1,pixels.size(),stdout) == pixels.size() ? 0 : 1;
}
